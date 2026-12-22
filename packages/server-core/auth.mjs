import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import crypto from 'node:crypto';

let _adminApp;
let _db;
let _auth;

export function initFirebaseAdmin(firebaseConfig) {
  if (!_adminApp) {
    _adminApp = getApps().length > 0
      ? getApps()[0]
      : initializeApp({ projectId: firebaseConfig.projectId });
    _auth = getAuth(_adminApp);
    _db = getFirestore(_adminApp, firebaseConfig.firestoreDatabaseId);
    _db.settings({ ignoreUndefinedProperties: true });
  }
  return { app: _adminApp, auth: _auth, db: _db };
}

export const OWNER_EMAILS = new Set(
  (process.env.OWNER_EMAIL || 'aimssssff@gmail.com')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
);
export const OWNER_EMAIL = [...OWNER_EMAILS][0] || 'aimssssff@gmail.com';

export const ROLE_RANK = {
  SUPER_ADMIN: 100,
  ACADEMY_DIRECTOR: 90,
  PROVINCIAL_COORDINATOR: 80,
  CENTER_HEAD: 70,
  SUBJECT_LEAD: 65,
  MARKING_PANELIST: 50,
  HALL_INVIGILATOR: 40,
  PARENT_GUARDIAN: 20,
  STUDENT: 10,
};

export const STAFF_ROLE_SET = new Set([
  'SUPER_ADMIN',
  'ACADEMY_DIRECTOR',
  'PROVINCIAL_COORDINATOR',
  'CENTER_HEAD',
  'SUBJECT_LEAD',
  'MARKING_PANELIST',
  'HALL_INVIGILATOR',
]);

export function createRateLimiter({ windowMs = 60_000, max = 120 } = {}) {
  const buckets = new Map();
  return (req, res, next) => {
    const key = req.user?.uid || req.ip || 'anon';
    const now = Date.now();
    let entry = buckets.get(key);
    if (!entry || now > entry.resetAt) {
      entry = { count: 0, resetAt: now + windowMs };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      return res.status(429).json({ error: 'Too many requests. Please slow down and try again.' });
    }
    next();
  };
}

export function createAuthMiddleware({ auth, db }) {
  async function loadStaffRole(decoded) {
    const ref = db.collection('staff_roles').doc(decoded.uid);
    const snap = await ref.get();
    if (snap.exists) {
      const data = snap.data();
      if (data?.active) return data;
    }
    // Bootstrap owner server-side ONLY on verified Google token matching OWNER_EMAILS
    const isVerified = Boolean(decoded.email_verified || decoded.emailVerified);
    const emailLower = (decoded.email || '').trim().toLowerCase();
    if (emailLower && OWNER_EMAILS.has(emailLower) && isVerified) {
      const ownerRecord = {
        uid: decoded.uid,
        email: emailLower,
        displayName: decoded.name || 'Academy Owner',
        role: 'SUPER_ADMIN',
        provinceIds: [],
        centerIds: [],
        subjectIds: [],
        linkedStudentUids: [],
        ratePerScriptLkr: 150,
        active: true,
        assignedBy: 'system-bootstrap',
        updatedAt: new Date().toISOString(),
      };
      await ref.set(ownerRecord, { merge: true });
      return ownerRecord;
    }
    return null;
  }

  async function requireAuth(req, res, next) {
    try {
      const header = req.headers.authorization || '';
      if (!header.startsWith('Bearer ')) {
        return res.status(401).json({ error: 'Please sign in to continue.' });
      }
      const token = header.slice(7).trim();
      if (!token) {
        return res.status(401).json({ error: 'Missing sign-in token.' });
      }
      const decoded = await auth.verifyIdToken(token);
      req.user = {
        uid: decoded.uid,
        email: (decoded.email || '').toLowerCase(),
        name: decoded.name || decoded.email || 'User',
        picture: decoded.picture || '',
        emailVerified: Boolean(decoded.email_verified),
      };
      next();
    } catch {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
  }

  function requireStaff(minRole = 'HALL_INVIGILATOR') {
    return async (req, res, next) => {
      await requireAuth(req, res, async () => {
        try {
          const staff = await loadStaffRole(req.user);
          if (!staff || !STAFF_ROLE_SET.has(staff.role)) {
            return res.status(403).json({ error: 'Staff access required for Meridian Ops.' });
          }
          if ((ROLE_RANK[staff.role] || 0) < (ROLE_RANK[minRole] || 0)) {
            return res.status(403).json({ error: `Requires ${minRole} access or higher.` });
          }
          req.staff = staff;
          next();
        } catch (err) {
          console.error('Staff role check failed:', err);
          return res.status(500).json({ error: 'Could not verify staff access.' });
        }
      });
    };
  }

  return { requireAuth, requireStaff, loadStaffRole };
}

export async function writeAuditLog(db, actor, action, targetPath, summary) {
  try {
    const id = `aud_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    await db.collection('audit_logs').doc(id).set({
      id,
      actorUid: actor?.uid || 'system',
      actorEmail: actor?.email || 'system',
      action,
      targetPath,
      summary: String(summary || '').slice(0, 400),
      createdAt: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Audit log write error:', err);
  }
}

/**
 * Persists a single server-owned Ed25519 keypair in Firestore `system_keys/id_card_signing`
 * (locked `allow read, write: if false` in firestore.rules) so both Cloud Run services share
 * the exact same signing identity without needing paid Secret Manager on Starter Tier.
 */
export async function getOrCreateSigningKeys(db) {
  const ref = db.collection('system_keys').doc('id_card_signing');
  const snap = await ref.get();
  if (snap.exists) {
    const data = snap.data();
    if (data?.privateKeyPem && data?.publicKeySpkiB64Url) {
      return data;
    }
  }
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const privateKeyPem = privateKey.export({ type: 'pkcs8', format: 'pem' });
  const publicKeyDer = publicKey.export({ type: 'spki', format: 'der' });
  const publicKeySpkiB64Url = Buffer.from(publicKeyDer).toString('base64url');
  const keyDoc = {
    algorithm: 'Ed25519',
    privateKeyPem,
    publicKeySpkiB64Url,
    createdAt: new Date().toISOString(),
  };
  await ref.set(keyDoc);
  return keyDoc;
}

export function signStudentIdPayload(privateKeyPem, payload) {
  const jsonBytes = Buffer.from(JSON.stringify(payload), 'utf8');
  const privKey = crypto.createPrivateKey(privateKeyPem);
  const sig = crypto.sign(null, jsonBytes, privKey);
  return `MRD1.${jsonBytes.toString('base64url')}.${sig.toString('base64url')}`;
}

export function verifyStudentIdTokenServer(publicKeySpkiB64Url, token) {
  if (!token || typeof token !== 'string') return { valid: false, reason: 'Empty token' };
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'MRD1') return { valid: false, reason: 'Invalid format' };
  try {
    const msg = Buffer.from(parts[1], 'base64url');
    const sig = Buffer.from(parts[2], 'base64url');
    const spkiDer = Buffer.from(publicKeySpkiB64Url, 'base64url');
    const pubKey = crypto.createPublicKey({ key: spkiDer, format: 'der', type: 'spki' });
    const ok = crypto.verify(null, msg, pubKey, sig);
    if (!ok) return { valid: false, reason: 'Signature mismatch' };
    return { valid: true, payload: JSON.parse(msg.toString('utf8')) };
  } catch (err) {
    return { valid: false, reason: err.message };
  }
}
