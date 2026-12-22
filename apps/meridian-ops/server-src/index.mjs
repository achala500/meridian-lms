import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import {
  EXAM_CENTERS,
  DISTRICTS,
  PROVINCES,
  SUBJECTS,
  CURRICULA,
  INTERNATIONAL_HUBS,
  BUILT_IN_FORM_TEMPLATES,
  computePaperReleaseStandings,
  calculateMarkerPayoutTotal,
  buildSafeCsv,
} from '../../../packages/shared/src/index.ts';
import {
  initFirebaseAdmin,
  createAuthMiddleware,
  createRateLimiter,
  getOrCreateSigningKeys,
  verifyStudentIdTokenServer,
  writeAuditLog,
} from '../../../packages/server-core/auth.mjs';
import { createStorageAdapter } from '../../../packages/server-core/storageAdapter.mjs';
import { generateInvoicePdf, generateSamplePaperPdf } from '../../../packages/server-core/pdfEngine.mjs';
import { seedPilotSandbox, wipePilotSandbox } from '../../../packages/server-core/seedSandbox.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '.');
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-applet-config.json'), 'utf8')
);

const { auth, db } = initFirebaseAdmin(firebaseConfig);
const { requireStaff } = createAuthMiddleware({ auth, db });
const storage = createStorageAdapter(db);
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 14 * 1024 * 1024 } });

const app = express();
app.set('trust proxy', 1);
app.use(
  helmet({
    crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", "'unsafe-inline'", 'https://apis.google.com', 'https://*.firebaseapp.com'],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com'],
        connectSrc: ["'self'", 'https://*.googleapis.com', 'https://*.firebaseio.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'],
        frameSrc: ["'self'", 'blob:', 'https://*.firebaseapp.com', 'https://accounts.google.com'],
      },
    },
  })
);
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api', createRateLimiter({ windowMs: 60_000, max: 200 }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'meridian-ops', storageDriver: storage.driver, time: new Date().toISOString() });
});

// Verify staff role & bootstrap owner
app.get('/api/ops/session', requireStaff('HALL_INVIGILATOR'), async (req, res) => {
  const keys = await getOrCreateSigningKeys(db);
  res.json({
    user: req.user,
    staff: req.staff,
    publicKeySpkiB64Url: keys.publicKeySpkiB64Url,
    studentAppUrl: process.env.STUDENT_APP_URL || '',
    catalog: {
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      internationalHubs: INTERNATIONAL_HUBS,
    },
  });
});

// Live Command Overview & Geo Analytics
app.get('/api/ops/overview', requireStaff('HALL_INVIGILATOR'), async (_req, res) => {
  try {
    const [usersSnap, papersSnap, subsSnap, slipsSnap, payoutSnap, scansSnap, centersSnap] = await Promise.all([
      db.collection('users').limit(200).get(),
      db.collection('papers').limit(50).get(),
      db.collection('submissions').limit(500).get(),
      db.collection('payment_slips').limit(100).get(),
      db.collection('marker_payout_ledger').limit(500).get(),
      db.collection('attendance_scans').limit(200).get(),
      db.collection('centers').limit(100).get(),
    ]);

    const subs = subsSnap.docs.map((d) => d.data());
    const slips = slipsSnap.docs.map((d) => d.data());
    const payouts = payoutSnap.docs.map((d) => d.data());
    const users = usersSnap.docs.map((d) => d.data());
    const centers = centersSnap.empty ? EXAM_CENTERS : centersSnap.docs.map((d) => d.data());

    const markedCount = subs.filter((s) => ['MARKED', 'QA_VERIFIED', 'RELEASED'].includes(s.status)).length;
    const slipsCleared = slips.filter((s) => s.status === 'APPROVED').length;
    const districtCounts = {};
    for (const u of users) {
      if (u.districtId) districtCounts[u.districtId] = (districtCounts[u.districtId] || 0) + 1;
    }
    for (const c of centers) {
      districtCounts[c.districtId] = (districtCounts[c.districtId] || 0);
    }

    const payoutTotals = calculateMarkerPayoutTotal(payouts);
    res.json({
      kpis: {
        totalStudents: users.length,
        activePapers: papersSnap.size,
        scriptsTotal: subs.length,
        scriptsMarked: markedCount,
        markedPct: subs.length > 0 ? Math.round((markedCount / subs.length) * 1000) / 10 : 0,
        slipsPending: slips.filter((s) => s.status === 'PENDING').length,
        slipsCleared,
        slipsClearedPct: slips.length > 0 ? Math.round((slipsCleared / slips.length) * 1000) / 10 : 0,
        scansCount: scansSnap.size,
        pendingPayoutLkr: payoutTotals.pendingQaLkr + payoutTotals.approvedLkr,
        paidPayoutLkr: payoutTotals.paidLkr,
        activeCenters: centers.length,
        pendingNic: users.filter((u) => u.verificationStatus === 'PENDING').length,
      },
      districtCounts,
      centers,
      recentScans: scansSnap.docs.map((d) => d.data()).slice(0, 12),
    });
  } catch (err) {
    console.error('overview error:', err);
    res.status(500).json({ error: 'Could not load overview metrics.' });
  }
});

// Staff file download (slips, NICs, scripts)
app.get('/api/ops/files/:fileId', requireStaff('HALL_INVIGILATOR'), async (req, res) => {
  try {
    const file = await storage.readFile(req.params.fileId);
    if (!file) return res.status(404).json({ error: 'File not found.' });
    res.setHeader('Content-Type', file.meta.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${file.meta.fileName || 'document'}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.buffer);
  } catch {
    res.status(500).json({ error: 'Could not stream file.' });
  }
});

// Papers & Exam Studio
app.get('/api/ops/papers', requireStaff('MARKING_PANELIST'), async (_req, res) => {
  const snap = await db.collection('papers').limit(100).get();
  res.json({ papers: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/papers', requireStaff('SUBJECT_LEAD'), async (req, res) => {
  try {
    const body = req.body || {};
    const id = body.id ? String(body.id).replace(/[^a-zA-Z0-9_-]/g, '') : `pap_${Date.now()}`;
    let masterPdfFileId = body.masterPdfFileId;
    if (!masterPdfFileId && body.generateSamplePdf !== false) {
      const pdfBytes = await generateSamplePaperPdf({
        title: body.title || 'Meridian Paper',
        subjectName: body.subjectId || 'Physics',
        batchYear: body.batchYear || '2027',
      });
      const saved = await storage.saveFile({
        buffer: pdfBytes,
        fileName: `${id}-master.pdf`,
        ownerId: req.user.uid,
        purpose: 'paper_master',
        allowedMimes: ['application/pdf'],
      });
      masterPdfFileId = saved.fileId;
    }

    const status = String(body.status || 'DRAFT');
    const paper = {
      id,
      courseId: String(body.courseId || 'general'),
      subjectId: String(body.subjectId || 'physics'),
      title: String(body.title || 'Untitled Exam Paper').slice(0, 160),
      titleSi: String(body.titleSi || '').slice(0, 160),
      mode: ['NORMAL', 'SPLIT', 'ALT_SESSION', 'COMBINED_SPLIT'].includes(body.mode) ? body.mode : 'NORMAL',
      status,
      isPublicPaper: Boolean(body.isPublicPaper),
      isPublic: Boolean(body.isPublicPaper) && status !== 'DRAFT',
      monthKey: String(body.monthKey || new Date().toISOString().slice(0, 7)),
      batchYear: String(body.batchYear || '2027'),
      durationMinutes: Number(body.durationMinutes || 180),
      mcqCount: Number(body.mcqCount || 50),
      mcqMaxMarks: Number(body.mcqMaxMarks || 50),
      partTwoMaxMarks: Number(body.partTwoMaxMarks || 50),
      markerRateLkr: Number(body.markerRateLkr || 150),
      opensAt: body.opensAt || new Date().toISOString(),
      closesAt: body.closesAt || new Date(Date.now() + 3 * 3600_000).toISOString(),
      sessions: Array.isArray(body.sessions) ? body.sessions : [],
      rubric: Array.isArray(body.rubric) ? body.rubric : [
        { id: 'r1', label: 'Structured Part A', maxMarks: 25, criteria: 'Method, equations, and units.' },
        { id: 'r2', label: 'Essay Part B', maxMarks: 25, criteria: 'Complete reasoning and final answer.' },
      ],
      mcqQuestions: Array.isArray(body.mcqQuestions)
        ? body.mcqQuestions.map(({ correctIndex: _ci, explanation: _ex, ...q }) => q)
        : [],
      masterPdfFileId,
      masterPdfSiFileId: masterPdfFileId,
      createdBy: req.user.uid,
      updatedAt: new Date().toISOString(),
    };
    await db.collection('papers').doc(id).set(paper, { merge: true });
    if (body.answerKeys && typeof body.answerKeys === 'object') {
      await db.collection('paper_answer_keys').doc(id).set({
        paperId: id,
        answers: body.answerKeys,
        updatedAt: new Date().toISOString(),
      });
    }
    await writeAuditLog(db, req.user, 'PAPER_UPSERT', `papers/${id}`, `Saved ${paper.title}`);
    res.json({ ok: true, paper });
  } catch (err) {
    console.error('create paper error:', err);
    res.status(500).json({ error: 'Could not save paper.' });
  }
});

// Upload Master PDF for paper
app.post('/api/ops/papers/:id/pdf', requireStaff('SUBJECT_LEAD'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Select a PDF file.' });
    const saved = await storage.saveFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname,
      ownerId: req.user.uid,
      purpose: 'paper_master',
      allowedMimes: ['application/pdf'],
    });
    const field = req.body?.medium === 'si' ? 'masterPdfSiFileId' : 'masterPdfFileId';
    await db.collection('papers').doc(req.params.id).set({ [field]: saved.fileId, updatedAt: new Date().toISOString() }, { merge: true });
    res.json({ ok: true, file: saved });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Hold-to-Confirm Staged Release -> Computes Z-Score, Ranks & Reward Points!
app.post('/api/ops/papers/:id/release', requireStaff('SUBJECT_LEAD'), async (req, res) => {
  if (req.headers['x-confirm-hold'] !== 'true') {
    return res.status(400).json({ error: 'Hold-to-confirm safety check required before releasing marks.' });
  }
  try {
    const paperRef = db.collection('papers').doc(req.params.id);
    const pSnap = await paperRef.get();
    if (!pSnap.exists) return res.status(404).json({ error: 'Paper not found.' });
    const paper = pSnap.data();

    const subsSnap = await db.collection('submissions').where('paperId', '==', paper.id).get();
    const subs = subsSnap.docs.map((d) => d.data());
    if (subs.length === 0) return res.status(400).json({ error: 'No submissions to release yet.' });

    const maxTotal = Number(paper.mcqMaxMarks || 50) + Number(paper.partTwoMaxMarks || 50);
    const ranked = computePaperReleaseStandings(subs, maxTotal);

    const batch = db.batch();
    for (const s of ranked) {
      batch.set(db.collection('submissions').doc(s.id), s, { merge: true });
    }
    batch.set(paperRef, { status: 'RELEASED', releasedAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, { merge: true });
    await batch.commit();

    // Grant reward points to real user docs
    for (const s of ranked) {
      if (s.ownerId && !String(s.ownerId).startsWith('pilot-student-') && s.rewardEarned) {
        const uRef = db.collection('users').doc(s.ownerId);
        await db.runTransaction(async (tx) => {
          const uSnap = await tx.get(uRef);
          if (uSnap.exists) {
            tx.update(uRef, { rewardPoints: Number(uSnap.data()?.rewardPoints || 0) + Number(s.rewardEarned) });
          }
        }).catch(() => {});
      }
    }

    await writeAuditLog(db, req.user, 'PAPER_RELEASE', `papers/${paper.id}`, `Released marks & ranks for ${ranked.length} submissions`);
    res.json({ ok: true, releasedCount: ranked.length });
  } catch (err) {
    console.error('release error:', err);
    res.status(500).json({ error: 'Could not release marks.' });
  }
});

// ATOMIC ZERO DOUBLE-MARKING QUEUE
app.get('/api/ops/marking/queue', requireStaff('MARKING_PANELIST'), async (req, res) => {
  try {
    const paperId = req.query.paperId ? String(req.query.paperId) : null;
    const snap = paperId
      ? await db.collection('submissions').where('paperId', '==', paperId).limit(200).get()
      : await db.collection('submissions').limit(200).get();
    const queue = snap.docs.map((d) => {
      const s = d.data();
      // Blind marking: strip student PII for MARKING_PANELIST
      const isSenior = ['SUPER_ADMIN', 'ACADEMY_DIRECTOR', 'SUBJECT_LEAD'].includes(req.staff.role);
      return {
        ...s,
        ownerId: isSenior ? s.ownerId : undefined,
        studentId: isSenior ? s.studentId : s.blindCode,
      };
    });
    res.json({ queue });
  } catch (err) {
    console.error('queue error:', err);
    res.status(500).json({ error: 'Could not load marking queue.' });
  }
});

app.post('/api/ops/marking/claim-next', requireStaff('MARKING_PANELIST'), async (req, res) => {
  try {
    const paperId = req.body?.paperId ? String(req.body.paperId) : null;
    const baseQuery = paperId
      ? db.collection('submissions').where('paperId', '==', paperId).limit(100)
      : db.collection('submissions').limit(100);

    const claimed = await db.runTransaction(async (tx) => {
      const snap = await tx.get(baseQuery);
      const nowMs = Date.now();
      let candidate = null;
      for (const doc of snap.docs) {
        const s = doc.data();
        if (s.status === 'MARKED' || s.status === 'QA_VERIFIED' || s.status === 'RELEASED') continue;
        const leaseExpired = s.claimStatus === 'CLAIMED' && s.leaseExpiresAt && new Date(s.leaseExpiresAt).getTime() < nowMs;
        const alreadyMine = s.claimStatus === 'CLAIMED' && s.claimedBy === req.user.uid;
        if (s.claimStatus === 'UNASSIGNED' || leaseExpired || alreadyMine) {
          candidate = { ref: doc.ref, data: s };
          break;
        }
      }
      if (!candidate) return null;
      const leaseExpiresAt = new Date(nowMs + 45 * 60_000).toISOString();
      const patch = {
        status: 'MARKING',
        claimStatus: 'CLAIMED',
        claimedBy: req.user.uid,
        claimedByEmail: req.user.email,
        leaseExpiresAt,
      };
      tx.update(candidate.ref, patch);
      return { ...candidate.data, ...patch };
    });

    if (!claimed) {
      return res.status(404).json({ error: 'All scripts are currently claimed or marked.' });
    }
    const paperSnap = await db.collection('papers').doc(claimed.paperId).get();
    res.json({
      ok: true,
      submission: { ...claimed, ownerId: undefined, studentId: claimed.blindCode },
      paper: paperSnap.exists ? { id: paperSnap.data().id, title: paperSnap.data().title, rubric: paperSnap.data().rubric, markerRateLkr: paperSnap.data().markerRateLkr } : null,
    });
  } catch (err) {
    console.error('claim-next error:', err);
    res.status(500).json({ error: 'Could not claim next script.' });
  }
});

app.post('/api/ops/marking/:submissionId/grade', requireStaff('MARKING_PANELIST'), async (req, res) => {
  try {
    const { rubricScores, partTwoScore, markerFeedback } = req.body || {};
    const subRef = db.collection('submissions').doc(req.params.submissionId);
    const out = await db.runTransaction(async (tx) => {
      const snap = await tx.get(subRef);
      if (!snap.exists) throw new Error('Submission not found.');
      const s = snap.data();
      const isLead = ['SUPER_ADMIN', 'ACADEMY_DIRECTOR', 'SUBJECT_LEAD'].includes(req.staff.role);
      if (s.claimedBy !== req.user.uid && !isLead) {
        throw new Error('This script is locked by another marker. Claim a different script.');
      }
      const pSnap = await tx.get(db.collection('papers').doc(s.paperId));
      const rateLkr = Number(pSnap.data()?.markerRateLkr || req.staff.ratePerScriptLkr || 150);

      let scoreNum = Number(partTwoScore);
      if (rubricScores && typeof rubricScores === 'object' && Number.isNaN(scoreNum)) {
        scoreNum = Object.values(rubricScores).reduce((acc, v) => acc + Number(v || 0), 0);
      }
      scoreNum = Math.max(0, Number.isFinite(scoreNum) ? scoreNum : 0);

      const now = new Date().toISOString();
      tx.update(subRef, {
        rubricScores: rubricScores || {},
        partTwoScore: scoreNum,
        markerFeedback: String(markerFeedback || '').slice(0, 2000),
        status: 'MARKED',
        claimStatus: 'COMPLETED',
        markedAt: now,
      });

      const ledgerId = `pay_${s.id}_${req.user.uid.slice(0, 6)}`;
      tx.set(db.collection('marker_payout_ledger').doc(ledgerId), {
        id: ledgerId,
        paperId: s.paperId,
        paperTitle: pSnap.data()?.title || s.paperId,
        submissionId: s.id,
        blindCode: s.blindCode,
        markerUid: req.user.uid,
        markerEmail: req.user.email,
        rateLkr,
        status: 'PENDING_QA',
        markedAt: now,
      });
      return { submissionId: s.id, ledgerId, rateLkr, partTwoScore: scoreNum };
    });

    await writeAuditLog(db, req.user, 'SCRIPT_MARKED', `submissions/${out.submissionId}`, `Marked ${out.submissionId} (LKR ${out.rateLkr} accrued)`);
    res.json({ ok: true, ...out });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not save marks.' });
  }
});

app.post('/api/ops/marking/:submissionId/release-lock', requireStaff('MARKING_PANELIST'), async (req, res) => {
  const ref = db.collection('submissions').doc(req.params.submissionId);
  const snap = await ref.get();
  if (!snap.exists) return res.status(404).json({ error: 'Not found.' });
  const isLead = ['SUPER_ADMIN', 'ACADEMY_DIRECTOR', 'SUBJECT_LEAD'].includes(req.staff.role);
  if (snap.data()?.claimedBy !== req.user.uid && !isLead) return res.status(403).json({ error: 'Not locked by you.' });
  await ref.update({ claimStatus: 'UNASSIGNED', claimedBy: null, leaseExpiresAt: null, status: 'SUBMITTED' });
  res.json({ ok: true });
});

// Marker Payroll Ledger
app.get('/api/ops/payroll', requireStaff('MARKING_PANELIST'), async (req, res) => {
  const isFinance = ['SUPER_ADMIN', 'ACADEMY_DIRECTOR', 'SUBJECT_LEAD'].includes(req.staff.role);
  const snap = isFinance
    ? await db.collection('marker_payout_ledger').limit(500).get()
    : await db.collection('marker_payout_ledger').where('markerUid', '==', req.user.uid).limit(200).get();
  const entries = snap.docs.map((d) => d.data());
  res.json({ entries, totals: calculateMarkerPayoutTotal(entries) });
});

app.post('/api/ops/payroll/approve', requireStaff('ACADEMY_DIRECTOR'), async (req, res) => {
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const batch = db.batch();
  ids.forEach((id) => batch.set(db.collection('marker_payout_ledger').doc(String(id)), { status: 'APPROVED' }, { merge: true }));
  await batch.commit();
  await writeAuditLog(db, req.user, 'PAYROLL_APPROVE', 'marker_payout_ledger', `Approved ${ids.length} marker entries`);
  res.json({ ok: true });
});

app.post('/api/ops/payroll/settle', requireStaff('SUPER_ADMIN'), async (req, res) => {
  if (req.headers['x-confirm-hold'] !== 'true') {
    return res.status(400).json({ error: 'Hold-to-confirm required before settling payouts.' });
  }
  const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
  const now = new Date().toISOString();
  const batch = db.batch();
  ids.forEach((id) => batch.set(db.collection('marker_payout_ledger').doc(String(id)), { status: 'PAID', settledAt: now, settledBy: req.user.email }, { merge: true }));
  await batch.commit();
  await writeAuditLog(db, req.user, 'PAYROLL_SETTLE', 'marker_payout_ledger', `Settled ${ids.length} payouts`);
  res.json({ ok: true });
});

app.get('/api/ops/payroll/export.csv', requireStaff('ACADEMY_DIRECTOR'), async (_req, res) => {
  const snap = await db.collection('marker_payout_ledger').limit(1000).get();
  const csv = buildSafeCsv(
    ['LedgerID', 'MarkerEmail', 'Paper', 'BlindCode', 'RateLKR', 'Status', 'MarkedAt'],
    snap.docs.map((d) => {
      const e = d.data();
      return [e.id, e.markerEmail, e.paperTitle, e.blindCode, e.rateLkr, e.status, e.markedAt];
    })
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="meridian-marker-payroll.csv"');
  res.send(csv);
});

// Offline Gate Scanner Sync
app.get('/api/ops/scanner/sync', requireStaff('HALL_INVIGILATOR'), async (_req, res) => {
  const [keys, usersSnap, enrollSnap] = await Promise.all([
    getOrCreateSigningKeys(db),
    db.collection('users').limit(300).get(),
    db.collection('enrollments').where('status', '==', 'PAID').limit(500).get(),
  ]);
  const paidSet = new Set(enrollSnap.docs.map((d) => d.data().ownerId));
  const roster = usersSnap.docs.map((d) => {
    const u = d.data();
    return {
      uid: u.uid,
      studentId: u.studentId,
      displayName: u.displayName,
      batchYear: u.batchYear,
      centerId: u.centerId,
      verificationStatus: u.verificationStatus,
      accountStatus: u.accountStatus,
      hasPaidActive: paidSet.has(u.uid),
    };
  });
  res.json({ publicKeySpkiB64Url: keys.publicKeySpkiB64Url, roster, syncedAt: new Date().toISOString() });
});

app.post('/api/ops/scanner/sync-scans', requireStaff('HALL_INVIGILATOR'), async (req, res) => {
  const scans = Array.isArray(req.body?.scans) ? req.body.scans : [];
  const keys = await getOrCreateSigningKeys(db);
  const results = [];
  for (const scan of scans.slice(0, 100)) {
    const verified = scan.token ? verifyStudentIdTokenServer(keys.publicKeySpkiB64Url, scan.token) : { valid: false };
    const id = scan.id ? String(scan.id).slice(0, 80) : `scn_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const record = {
      id,
      studentUid: verified.payload?.uid || scan.studentUid || '',
      studentId: verified.payload?.sid || String(scan.studentId || 'UNKNOWN'),
      centerId: String(scan.centerId || 'c001'),
      paperId: String(scan.paperId || ''),
      scriptBarcode: String(scan.scriptBarcode || ''),
      scannedBy: req.user.uid,
      result: verified.valid ? (scan.result || 'VERIFIED_PAID') : 'INVALID_SIG',
      scannedAt: scan.scannedAt || new Date().toISOString(),
    };
    await db.collection('attendance_scans').doc(id).set(record, { merge: true });
    results.push(record);
  }
  res.json({ ok: true, results });
});

// Courses, Centers, Users, Verifications, Slips, Invoices, Tutes, Calendar, Board, Forms, Messages, Roles, Audit
app.get('/api/ops/courses', requireStaff('MARKING_PANELIST'), async (_req, res) => {
  const snap = await db.collection('courses').limit(100).get();
  res.json({ courses: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/courses', requireStaff('SUBJECT_LEAD'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id).replace(/[^a-zA-Z0-9_-]/g, '') : `crs_${Date.now()}`;
  const course = {
    id,
    title: String(b.title || 'Untitled Course').slice(0, 160),
    titleSi: String(b.titleSi || '').slice(0, 160),
    subjectId: String(b.subjectId || 'physics'),
    curriculum: String(b.curriculum || 'SL_AL'),
    batchYear: String(b.batchYear || '2027'),
    teacherName: String(b.teacherName || '').slice(0, 120),
    teacherRole: String(b.teacherRole || '').slice(0, 120),
    classType: String(b.classType || 'THEORY'),
    deliveryMode: String(b.deliveryMode || 'HYBRID'),
    monthlyFeeLkr: Number(b.monthlyFeeLkr || 0),
    bundleFeeLkr: Number(b.bundleFeeLkr || 0),
    isFree: Boolean(b.isFree),
    summary: String(b.summary || '').slice(0, 1000),
    telegramHandle: String(b.telegramHandle || '').slice(0, 80),
    lessons: Array.isArray(b.lessons) ? b.lessons : [],
    published: Boolean(b.published),
    isPublic: Boolean(b.isPublic),
    updatedAt: new Date().toISOString(),
  };
  await db.collection('courses').doc(id).set(course, { merge: true });
  await writeAuditLog(db, req.user, 'COURSE_UPSERT', `courses/${id}`, course.title || id);
  res.json({ ok: true, course });
});

app.get('/api/ops/centers', requireStaff('HALL_INVIGILATOR'), async (_req, res) => {
  const snap = await db.collection('centers').limit(100).get();
  res.json({ centers: snap.empty ? EXAM_CENTERS : snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/centers', requireStaff('PROVINCIAL_COORDINATOR'), async (req, res) => {
  const b = req.body || {};
  const id = String(b.id || `c${Date.now()}`).slice(0, 16);
  await db.collection('centers').doc(id).set({ ...b, id, active: b.active !== false }, { merge: true });
  res.json({ ok: true, id });
});

app.get('/api/ops/users', requireStaff('CENTER_HEAD'), async (_req, res) => {
  const snap = await db.collection('users').limit(300).get();
  res.json({ users: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/users/:uid/verify', requireStaff('CENTER_HEAD'), async (req, res) => {
  const status = req.body?.status === 'APPROVED' ? 'APPROVED' : 'REJECTED';
  const note = String(req.body?.note || '');
  await db.collection('users').doc(req.params.uid).set({
    verificationStatus: status,
    verificationNote: note,
    accountStatus: status === 'APPROVED' ? 'ACTIVE' : 'PROVISIONAL',
    updatedAt: new Date().toISOString(),
  }, { merge: true });
  await writeAuditLog(db, req.user, `NIC_${status}`, `users/${req.params.uid}`, note || status);
  res.json({ ok: true });
});

app.get('/api/ops/slips', requireStaff('CENTER_HEAD'), async (_req, res) => {
  const snap = await db.collection('payment_slips').limit(200).get();
  res.json({ slips: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/slips/:id/review', requireStaff('ACADEMY_DIRECTOR'), async (req, res) => {
  const approve = req.body?.status === 'APPROVED';
  const slipRef = db.collection('payment_slips').doc(req.params.id);
  const snap = await slipRef.get();
  if (!snap.exists) return res.status(404).json({ error: 'Slip not found.' });
  const slip = snap.data();
  const now = new Date().toISOString();
  const batch = db.batch();
  batch.set(slipRef, {
    status: approve ? 'APPROVED' : 'REJECTED',
    reviewNote: String(req.body?.note || ''),
    reviewedBy: req.user.email,
    reviewedAt: now,
  }, { merge: true });

  const enrollId = `${slip.ownerId}_${slip.courseId}_${slip.monthKey}`.replace(/[^a-zA-Z0-9_-]/g, '_');
  batch.set(db.collection('enrollments').doc(enrollId), {
    id: enrollId,
    ownerId: slip.ownerId,
    courseId: slip.courseId,
    monthKey: slip.monthKey,
    status: approve ? 'PAID' : 'EXPIRED',
    source: 'BANK_SLIP',
    updatedAt: now,
  }, { merge: true });

  if (approve) {
    const invId = `inv_${Date.now()}`;
    batch.set(db.collection('invoices').doc(invId), {
      id: invId,
      invoiceNumber: `REC-${Date.now().toString().slice(-6)}`,
      ownerId: slip.ownerId,
      kind: 'STUDENT_FEE',
      recipientName: slip.studentName,
      recipientEmail: '',
      recipientRef: slip.studentId,
      lineItems: [{ id: '1', description: `${slip.courseTitle} (${slip.monthKey})`, quantity: 1, unitPriceLkr: Number(slip.amountLkr || 0) }],
      subtotalLkr: Number(slip.amountLkr || 0),
      discountLkr: 0,
      totalLkr: Number(slip.amountLkr || 0),
      status: 'PAID',
      dueDate: now.slice(0, 10),
      createdAt: now,
      updatedAt: now,
    });
  }
  await batch.commit();
  await writeAuditLog(db, req.user, approve ? 'SLIP_APPROVED' : 'SLIP_REJECTED', `payment_slips/${slip.id}`, `${slip.studentId} - ${slip.monthKey}`);
  res.json({ ok: true });
});

app.get('/api/ops/invoices', requireStaff('ACADEMY_DIRECTOR'), async (_req, res) => {
  const snap = await db.collection('invoices').limit(200).get();
  res.json({ invoices: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/invoices', requireStaff('ACADEMY_DIRECTOR'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `inv_${Date.now()}`;
  const items = Array.isArray(b.lineItems) ? b.lineItems : [];
  const subtotalLkr = items.reduce((acc, i) => acc + Number(i.quantity || 0) * Number(i.unitPriceLkr || 0), 0);
  const discountLkr = Math.max(0, Number(b.discountLkr || 0));
  const inv = {
    ...b,
    id,
    invoiceNumber: b.invoiceNumber || `INV-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    subtotalLkr,
    discountLkr,
    totalLkr: Math.max(0, subtotalLkr - discountLkr),
    status: b.status || 'DRAFT',
    updatedAt: new Date().toISOString(),
    createdAt: b.createdAt || new Date().toISOString(),
  };
  await db.collection('invoices').doc(id).set(inv, { merge: true });
  res.json({ ok: true, invoice: inv });
});

app.get('/api/ops/invoices/:id/pdf', requireStaff('ACADEMY_DIRECTOR'), async (req, res) => {
  const snap = await db.collection('invoices').doc(req.params.id).get();
  if (!snap.exists) return res.status(404).json({ error: 'Invoice not found.' });
  const pdf = await generateInvoicePdf(snap.data());
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${snap.data().invoiceNumber || 'invoice'}.pdf"`);
  res.send(pdf);
});

app.get('/api/ops/tutes', requireStaff('CENTER_HEAD'), async (_req, res) => {
  const snap = await db.collection('tute_dispatches').limit(200).get();
  res.json({ dispatches: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/tutes', requireStaff('CENTER_HEAD'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `tut_${Date.now()}`;
  const doc = { ...b, id, status: b.status || 'PACKED', updatedAt: new Date().toISOString() };
  await db.collection('tute_dispatches').doc(id).set(doc, { merge: true });
  res.json({ ok: true, dispatch: doc });
});

app.get('/api/ops/calendar', requireStaff('HALL_INVIGILATOR'), async (_req, res) => {
  const snap = await db.collection('calendar_events').limit(200).get();
  res.json({ events: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/calendar', requireStaff('CENTER_HEAD'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `evt_${Date.now()}`;
  await db.collection('calendar_events').doc(id).set({ ...b, id }, { merge: true });
  res.json({ ok: true, id });
});

app.get('/api/ops/board', requireStaff('MARKING_PANELIST'), async (_req, res) => {
  const snap = await db.collection('board_cards').limit(200).get();
  res.json({ cards: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/board', requireStaff('MARKING_PANELIST'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `brd_${Date.now()}`;
  await db.collection('board_cards').doc(id).set({ ...b, id, updatedAt: new Date().toISOString() }, { merge: true });
  res.json({ ok: true, id });
});

app.get('/api/ops/forms', requireStaff('CENTER_HEAD'), async (_req, res) => {
  const snap = await db.collection('forms').limit(100).get();
  const custom = snap.docs.map((d) => d.data());
  const slugs = new Set(custom.map((f) => f.slug));
  res.json({ forms: [...custom, ...BUILT_IN_FORM_TEMPLATES.filter((t) => !slugs.has(t.slug))] });
});

app.post('/api/ops/forms', requireStaff('CENTER_HEAD'), async (req, res) => {
  const b = req.body || {};
  const id = b.id ? String(b.id) : `frm_${Date.now()}`;
  const slug = String(b.slug || id).toLowerCase().replace(/[^a-z0-9-]/g, '-');
  const form = { ...b, id, slug, active: b.active !== false, createdBy: req.user.uid, updatedAt: new Date().toISOString() };
  await db.collection('forms').doc(id).set(form, { merge: true });
  await writeAuditLog(db, req.user, 'FORM_SAVED', `forms/${id}`, form.title || slug);
  res.json({ ok: true, form });
});

app.get('/api/ops/forms/:id/responses', requireStaff('CENTER_HEAD'), async (req, res) => {
  const snap = await db.collection('form_responses').where('formId', '==', req.params.id).limit(300).get();
  res.json({ responses: snap.docs.map((d) => d.data()) });
});

app.get('/api/ops/forms/:id/export.csv', requireStaff('CENTER_HEAD'), async (req, res) => {
  const snap = await db.collection('form_responses').where('formId', '==', req.params.id).limit(1000).get();
  const rows = snap.docs.map((d) => d.data());
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r.answers || {})))];
  const csv = buildSafeCsv(
    ['ResponseID', 'Respondent', 'Status', 'SubmittedAt', ...keys],
    rows.map((r) => [r.id, r.respondentEmail || '', r.status, r.submittedAt, ...keys.map((k) => r.answers?.[k] ?? '')])
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="form-${req.params.id}.csv"`);
  res.send(csv);
});

app.get('/api/ops/messages', requireStaff('HALL_INVIGILATOR'), async (_req, res) => {
  const snap = await db.collection('messages').limit(200).get();
  const messages = snap.docs.map((d) => d.data()).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ messages });
});

app.post('/api/ops/messages', requireStaff('CENTER_HEAD'), async (req, res) => {
  const b = req.body || {};
  const id = `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const msg = {
    id,
    threadId: b.threadId || `thr_${Date.now()}`,
    channel: b.channel || 'EMAIL',
    senderUid: req.user.uid,
    senderName: req.user.name,
    senderEmail: req.user.email,
    recipientUid: b.recipientUid || '',
    recipientEmail: b.recipientEmail || '',
    targetAudience: b.targetAudience || '',
    subject: String(b.subject || '').slice(0, 180),
    body: String(b.body || '').slice(0, 8000),
    status: b.status || 'SENT',
    createdAt: new Date().toISOString(),
  };
  await db.collection('messages').doc(id).set(msg);
  await writeAuditLog(db, req.user, `MSG_${msg.channel}`, `messages/${id}`, msg.subject || 'Broadcast');
  res.json({ ok: true, message: msg });
});

app.get('/api/ops/regrades', requireStaff('MARKING_PANELIST'), async (_req, res) => {
  const snap = await db.collection('regrade_tickets').limit(200).get();
  res.json({ tickets: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/regrades/:id/resolve', requireStaff('SUBJECT_LEAD'), async (req, res) => {
  const { status, resolutionNote } = req.body || {};
  await db.collection('regrade_tickets').doc(req.params.id).set({
    status: ['UPDATED', 'DISMISSED', 'IN_REVIEW'].includes(status) ? status : 'IN_REVIEW',
    resolutionNote: String(resolutionNote || ''),
    resolvedBy: req.user.email,
    updatedAt: new Date().toISOString(),
  }, { merge: true });
  await writeAuditLog(db, req.user, 'REGRADE_RESOLVE', `regrade_tickets/${req.params.id}`, status);
  res.json({ ok: true });
});

app.get('/api/ops/roles', requireStaff('SUPER_ADMIN'), async (_req, res) => {
  const snap = await db.collection('staff_roles').limit(200).get();
  res.json({ roles: snap.docs.map((d) => d.data()) });
});

app.post('/api/ops/roles', requireStaff('SUPER_ADMIN'), async (req, res) => {
  const b = req.body || {};
  if (!b.uid || !b.role) return res.status(400).json({ error: 'UID and role are required.' });
  const record = {
    uid: String(b.uid).trim(),
    email: String(b.email || '').trim().toLowerCase(),
    displayName: String(b.displayName || ''),
    role: String(b.role),
    provinceIds: Array.isArray(b.provinceIds) ? b.provinceIds : [],
    centerIds: Array.isArray(b.centerIds) ? b.centerIds : [],
    subjectIds: Array.isArray(b.subjectIds) ? b.subjectIds : [],
    linkedStudentUids: Array.isArray(b.linkedStudentUids) ? b.linkedStudentUids : [],
    ratePerScriptLkr: Number(b.ratePerScriptLkr || 150),
    active: b.active !== false,
    assignedBy: req.user.email,
    updatedAt: new Date().toISOString(),
  };
  await db.collection('staff_roles').doc(record.uid).set(record, { merge: true });
  await writeAuditLog(db, req.user, 'ROLE_ASSIGNED', `staff_roles/${record.uid}`, `${record.email} -> ${record.role}`);
  res.json({ ok: true, role: record });
});

app.get('/api/ops/audit', requireStaff('ACADEMY_DIRECTOR'), async (_req, res) => {
  const snap = await db.collection('audit_logs').orderBy('createdAt', 'desc').limit(150).get().catch(() => db.collection('audit_logs').limit(150).get());
  res.json({ logs: snap.docs.map((d) => d.data()) });
});

// Owner-only Pilot Sandbox Seed & Wipe
app.post('/api/ops/sandbox/seed', requireStaff('SUPER_ADMIN'), async (req, res) => {
  try {
    const out = await seedPilotSandbox(db, storage, req.user);
    await writeAuditLog(db, req.user, 'SANDBOX_SEED', 'system', 'Seeded Pilot Sandbox v1');
    res.json({ ok: true, ...out });
  } catch (err) {
    console.error('sandbox seed error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/ops/sandbox/wipe', requireStaff('SUPER_ADMIN'), async (req, res) => {
  try {
    const out = await wipePilotSandbox(db);
    await writeAuditLog(db, req.user, 'SANDBOX_WIPE', 'system', `Wiped ${out.deleted} pilot docs`);
    res.json({ ok: true, ...out });
  } catch (err) {
    console.error('sandbox wipe error:', err);
    res.status(500).json({ error: err.message });
  }
});

// Static SPA assets & fallback
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h' }));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Ops API route not found.' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8081);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Meridian Ops running at http://localhost:${PORT}`);
});
