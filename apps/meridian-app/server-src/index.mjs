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
  DEMO_MCQ_QUESTIONS,
  REWARD_CATALOG,
  BUILT_IN_FORM_TEMPLATES,
  isValidSriLankanNic,
  isValidSriLankanPhone,
  formatStudentId,
  estimateAlGrade,
  assignCompetitionRanks,
} from '../../../packages/shared/src/index.ts';
import {
  initFirebaseAdmin,
  createAuthMiddleware,
  createRateLimiter,
  getOrCreateSigningKeys,
  signStudentIdPayload,
  writeAuditLog,
} from '../../../packages/server-core/auth.mjs';
import { createStorageAdapter } from '../../../packages/server-core/storageAdapter.mjs';
import {
  stampNicWatermark,
  generateInvoicePdf,
  generateReportCardPdf,
} from '../../../packages/server-core/pdfEngine.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '.');
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-applet-config.json'), 'utf8')
);

const { auth, db } = initFirebaseAdmin(firebaseConfig);
const { requireAuth, loadStaffRole } = createAuthMiddleware({ auth, db });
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
        imgSrc: ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com', 'https://images.unsplash.com'],
        connectSrc: ["'self'", 'https://*.googleapis.com', 'https://*.firebaseio.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'],
        frameSrc: ["'self'", 'https://*.firebaseapp.com', 'https://accounts.google.com'],
      },
    },
  })
);
app.use(compression());
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '2mb' }));
app.use('/api', createRateLimiter({ windowMs: 60_000, max: 180 }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'meridian-app', storageDriver: storage.driver, time: new Date().toISOString() });
});

// Public Bootstrap (No login wall!)
app.get('/api/public/bootstrap', async (_req, res) => {
  try {
    const [centersSnap, coursesSnap, eventsSnap, publicPapersSnap] = await Promise.all([
      db.collection('centers').where('active', '==', true).limit(100).get().catch(() => ({ empty: true, docs: [] })),
      db.collection('courses').where('isPublic', '==', true).limit(50).get().catch(() => ({ empty: true, docs: [] })),
      db.collection('calendar_events').where('isPublic', '==', true).limit(50).get().catch(() => ({ empty: true, docs: [] })),
      db.collection('papers').where('isPublic', '==', true).limit(30).get().catch(() => ({ empty: true, docs: [] })),
    ]);

    const centers = !centersSnap.empty
      ? centersSnap.docs.map((d) => d.data())
      : EXAM_CENTERS;
    const courses = coursesSnap.docs.map((d) => d.data());
    const events = eventsSnap.docs.map((d) => d.data());
    const papers = publicPapersSnap.docs.map((d) => {
      const p = d.data();
      // Never leak keys or correctIndex
      const cleanQuestions = Array.isArray(p.mcqQuestions)
        ? p.mcqQuestions.map(({ correctIndex: _c, explanation: _e, ...q }) => q)
        : [];
      return { ...p, accessCode: undefined, mcqQuestions: cleanQuestions };
    });

    res.json({
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      centers,
      courses,
      events,
      papers,
      demoMcqs: DEMO_MCQ_QUESTIONS,
      rewards: REWARD_CATALOG,
      opsUrl: process.env.OPS_APP_URL || '',
    });
  } catch (err) {
    console.error('bootstrap error:', err);
    res.json({
      provinces: PROVINCES,
      districts: DISTRICTS,
      curricula: CURRICULA,
      subjects: SUBJECTS,
      centers: EXAM_CENTERS,
      courses: [],
      events: [],
      papers: [],
      demoMcqs: DEMO_MCQ_QUESTIONS,
      rewards: REWARD_CATALOG,
    });
  }
});

// Public Form definition
app.get('/api/public/forms/:slug', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').slice(0, 80);
    const snap = await db.collection('forms').where('slug', '==', slug).limit(1).get();
    if (!snap.empty) {
      const form = snap.docs[0].data();
      if (!form.active) return res.status(404).json({ error: 'Form is closed.' });
      return res.json({ form });
    }
    const tpl = BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (tpl) return res.json({ form: tpl });
    return res.status(404).json({ error: 'Form not found.' });
  } catch {
    return res.status(500).json({ error: 'Could not load form.' });
  }
});

// Public non-auth form submit
app.post('/api/public/forms/:slug/submit', async (req, res) => {
  try {
    const slug = String(req.params.slug || '').slice(0, 80);
    const snap = await db.collection('forms').where('slug', '==', slug).limit(1).get();
    const form = !snap.empty
      ? snap.docs[0].data()
      : BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (!form || !form.active) return res.status(404).json({ error: 'Form not available.' });
    if (form.requiresAuth) return res.status(401).json({ error: 'Please sign in with Google to submit this form.' });

    let authedUser = null;
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      try {
        const decoded = await auth.verifyIdToken(authHeader.slice(7).trim());
        authedUser = { uid: decoded.uid, email: (decoded.email || '').toLowerCase(), name: decoded.name || decoded.email || 'Student' };
      } catch {
        // Public forms still accept anonymous submissions if token is stale
      }
    }

    const answers = req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {};
    const respondentEmail = authedUser?.email || String(req.body?.email || '').slice(0, 200);
    const id = `fr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const now = new Date().toISOString();
    const record = {
      id,
      formId: form.id,
      formTitle: form.title,
      ownerId: authedUser?.uid || 'public',
      respondentEmail,
      answers,
      status: 'NEW',
      submittedAt: now,
    };
    await db.collection('form_responses').doc(id).set(record);

    if (form.templateType === 'SURVEY_FEEDBACK') {
      const topic = String(answers.f_topic || 'Feedback');
      const detail = String(answers.f_message || Object.values(answers).join(' | ')).slice(0, 2000);
      await db.collection('messages').doc(`msg_${id}`).set({
        id: `msg_${id}`,
        threadId: `thr_${id}`,
        channel: 'CHAT',
        senderUid: authedUser?.uid || 'public',
        senderName: authedUser?.name || respondentEmail || 'Guest Student',
        senderEmail: respondentEmail,
        targetAudience: 'STAFF',
        subject: `${topic} (${id})`,
        body: detail,
        status: 'SENT',
        createdAt: now,
      });
    }

    res.json({ ok: true, id });
  } catch (err) {
    console.error('public form submit error:', err);
    res.status(500).json({ error: 'Could not save your response.' });
  }
});

// Current authenticated user profile
app.get('/api/me', requireAuth, async (req, res) => {
  try {
    const ref = db.collection('users').doc(req.user.uid);
    let snap = await ref.get();
    if (!snap.exists) {
      const now = new Date().toISOString();
      const profile = {
        uid: req.user.uid,
        email: req.user.email,
        displayName: req.user.name,
        photoUrl: req.user.picture,
        batchYear: '2027',
        curriculum: 'SL_AL',
        stream: 'PHYSICAL_SCIENCE',
        verificationStatus: 'UNSUBMITTED',
        accountStatus: 'PROVISIONAL',
        rewardPoints: 0,
        language: 'en',
        createdAt: now,
        updatedAt: now,
      };
      await ref.set(profile);
      snap = await ref.get();
    }
    const [enrollSnap, staff] = await Promise.all([
      db.collection('enrollments').where('ownerId', '==', req.user.uid).get(),
      loadStaffRole(req.user),
    ]);
    res.json({
      profile: snap.data(),
      enrollments: enrollSnap.docs.map((d) => d.data()),
      isStaff: Boolean(staff && staff.active),
      staffRole: staff?.role || null,
      opsAppUrl: process.env.OPS_APP_URL || '',
    });
  } catch (err) {
    console.error('/api/me error:', err);
    res.status(500).json({ error: 'Could not load your profile.' });
  }
});

// Update profile & generate permanent Student ID
app.put('/api/me/profile', requireAuth, async (req, res) => {
  try {
    const body = req.body || {};
    const updates = { updatedAt: new Date().toISOString() };
    if (body.displayName) updates.displayName = String(body.displayName).trim().slice(0, 120);
    if (body.school !== undefined) updates.school = String(body.school).trim().slice(0, 140);
    if (body.address !== undefined) updates.address = String(body.address).trim().slice(0, 260);
    if (body.provinceId) updates.provinceId = String(body.provinceId).slice(0, 16);
    if (body.districtId) updates.districtId = String(body.districtId).slice(0, 32);
    if (body.centerId) updates.centerId = String(body.centerId).slice(0, 16);
    if (body.batchYear) updates.batchYear = String(body.batchYear).slice(0, 8);
    if (body.stream) updates.stream = String(body.stream).slice(0, 32);
    if (body.curriculum) updates.curriculum = String(body.curriculum).slice(0, 24);
    if (body.language && ['en', 'si', 'ta'].includes(body.language)) updates.language = body.language;
    if (body.photoFileId) updates.photoFileId = String(body.photoFileId).slice(0, 80);
    if (body.nicFrontFileId) updates.nicFrontFileId = String(body.nicFrontFileId).slice(0, 80);
    if (body.nicBackFileId) updates.nicBackFileId = String(body.nicBackFileId).slice(0, 80);

    if (body.phone !== undefined && String(body.phone).trim()) {
      const cleanPhone = String(body.phone).trim();
      if (!isValidSriLankanPhone(cleanPhone)) {
        return res.status(400).json({ error: 'Please enter a valid Sri Lankan mobile number (e.g. 0771234567).' });
      }
      updates.phone = cleanPhone;
    }

    if (body.nic !== undefined && String(body.nic).trim()) {
      const cleanNic = String(body.nic).trim().toUpperCase();
      if (!isValidSriLankanNic(cleanNic)) {
        return res.status(400).json({ error: 'Please enter a valid Sri Lankan NIC (12 digits or 9 digits + V/X).' });
      }
      const dup = await db.collection('users').where('nic', '==', cleanNic).limit(2).get();
      const taken = dup.docs.some((d) => d.id !== req.user.uid);
      if (taken) {
        return res.status(409).json({ error: 'This NIC number is already registered on another account.' });
      }
      updates.nic = cleanNic;
    }

    const ref = db.collection('users').doc(req.user.uid);
    const snap = await ref.get();
    const existing = snap.data() || {};

    if (!existing.studentId && (updates.batchYear || existing.batchYear)) {
      const subjectCode = (updates.stream || existing.stream) === 'BIOLOGICAL_SCIENCE' ? 'BIO' : 'PHY';
      const seqNum = Math.floor(1000 + crypto.randomInt(0, 8999));
      updates.studentId = formatStudentId(updates.batchYear || existing.batchYear || '2027', subjectCode, seqNum);
    }

    await ref.set(updates, { merge: true });
    const updated = (await ref.get()).data();
    res.json({ ok: true, profile: updated });
  } catch (err) {
    console.error('profile update error:', err);
    res.status(500).json({ error: 'Could not save your profile.' });
  }
});

// Submit 5-step Verification Center review
app.post('/api/me/submit-verification', requireAuth, async (req, res) => {
  try {
    const ref = db.collection('users').doc(req.user.uid);
    const snap = await ref.get();
    const u = snap.data();
    if (!u?.phone || !u?.nic || !u?.districtId) {
      return res.status(400).json({ error: 'Add your mobile number, NIC, and district first.' });
    }
    await ref.set({
      verificationStatus: 'PENDING',
      verificationNote: 'Submitted for 24-hour staff check.',
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    res.json({ ok: true, profile: (await ref.get()).data() });
  } catch (err) {
    console.error('submit verification error:', err);
    res.status(500).json({ error: 'Could not submit verification.' });
  }
});

// File Upload via StorageAdapter (magic-byte verified!)
app.post('/api/me/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Please select a file to upload.' });
    const purpose = String(req.body?.purpose || 'general').slice(0, 40);
    const allowedMimes = purpose === 'essay_script'
      ? ['application/pdf']
      : ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
    const result = await storage.saveFile({
      buffer: req.file.buffer,
      fileName: req.file.originalname,
      ownerId: req.user.uid,
      purpose,
      allowedMimes,
    });
    res.json({ ok: true, file: result });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Upload rejected.' });
  }
});

// Stream RBAC-verified file
app.get('/api/files/:fileId', requireAuth, async (req, res) => {
  try {
    const file = await storage.readFile(req.params.fileId);
    if (!file) return res.status(404).json({ error: 'File not found.' });
    if (file.meta.ownerId !== req.user.uid) {
      const staff = await db.collection('staff_roles').doc(req.user.uid).get();
      if (!staff.exists || !staff.data()?.active) {
        return res.status(403).json({ error: 'You do not have access to this file.' });
      }
    }
    res.setHeader('Content-Type', file.meta.mimeType || 'application/octet-stream');
    res.setHeader('Content-Disposition', `inline; filename="${file.meta.fileName || 'file'}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.buffer);
  } catch (err) {
    console.error('file stream error:', err);
    res.status(500).json({ error: 'Could not download file.' });
  }
});

// Signed Ed25519 Student ID Pass
app.get('/api/me/id-pass', requireAuth, async (req, res) => {
  try {
    const snap = await db.collection('users').doc(req.user.uid).get();
    const u = snap.data();
    if (!u) return res.status(404).json({ error: 'Profile not found.' });
    const studentId = u.studentId || formatStudentId(u.batchYear || '2027', u.stream === 'BIOLOGICAL_SCIENCE' ? 'BIO' : 'PHY', 1001);
    if (!u.studentId) {
      await db.collection('users').doc(req.user.uid).set({ studentId }, { merge: true });
    }
    const keys = await getOrCreateSigningKeys(db);
    const payload = {
      sid: studentId,
      uid: req.user.uid,
      batch: u.batchYear || '2027',
      center: u.centerId || 'c046',
      ver: 1,
    };
    const token = signStudentIdPayload(keys.privateKeyPem, payload);
    res.json({
      studentId,
      token,
      payload,
      publicKeySpkiB64Url: keys.publicKeySpkiB64Url,
      verificationStatus: u.verificationStatus || 'UNSUBMITTED',
      accountStatus: u.accountStatus || 'PROVISIONAL',
    });
  } catch (err) {
    console.error('id-pass error:', err);
    res.status(500).json({ error: 'Could not issue signed ID pass.' });
  }
});

// Papers list & detail (NEVER leaks answer keys!)
app.get('/api/papers', requireAuth, async (req, res) => {
  try {
    const [papersSnap, subsSnap] = await Promise.all([
      db.collection('papers').limit(50).get(),
      db.collection('submissions').where('ownerId', '==', req.user.uid).get(),
    ]);
    const subByPaper = new Map();
    subsSnap.docs.forEach((d) => {
      const s = d.data();
      subByPaper.set(s.paperId, s);
    });
    const papers = papersSnap.docs.map((d) => {
      const p = d.data();
      const cleanQuestions = Array.isArray(p.mcqQuestions)
        ? p.mcqQuestions.map(({ correctIndex: _c, explanation: _e, ...q }) => q)
        : [];
      const mySub = subByPaper.get(p.id) || null;
      return {
        ...p,
        accessCode: undefined,
        mcqQuestions: cleanQuestions,
        mySubmission: mySub
          ? {
              id: mySub.id,
              status: mySub.status,
              released: mySub.released,
              mcqScore: mySub.released || p.isPublicPaper ? mySub.mcqScore : undefined,
              partTwoScore: mySub.released ? mySub.partTwoScore : undefined,
              totalScore: mySub.released ? mySub.totalScore : undefined,
              zScore: mySub.released ? mySub.zScore : undefined,
              islandRank: mySub.released ? mySub.islandRank : undefined,
              districtRank: mySub.released ? mySub.districtRank : undefined,
              centerRank: mySub.released ? mySub.centerRank : undefined,
              grade: mySub.released ? mySub.grade : undefined,
              submittedAt: mySub.submittedAt,
            }
          : null,
      };
    });
    res.json({ papers });
  } catch (err) {
    console.error('/api/papers error:', err);
    res.status(500).json({ error: 'Could not load papers.' });
  }
});

// Download NIC-watermarked Course Paper PDF (or unlocked Public Paper PDF)
app.get('/api/papers/:id/pdf', requireAuth, async (req, res) => {
  try {
    const pSnap = await db.collection('papers').doc(req.params.id).get();
    if (!pSnap.exists) return res.status(404).json({ error: 'Paper not found.' });
    const paper = pSnap.data();
    const fileId = req.query.medium === 'si' ? (paper.masterPdfSiFileId || paper.masterPdfFileId) : paper.masterPdfFileId;
    if (!fileId) return res.status(404).json({ error: 'Paper PDF has not been uploaded yet.' });

    const file = await storage.readFile(fileId);
    if (!file) return res.status(404).json({ error: 'Master PDF file missing.' });

    if (paper.isPublicPaper) {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${paper.id}.pdf"`);
      return res.send(file.buffer);
    }

    const uSnap = await db.collection('users').doc(req.user.uid).get();
    const u = uSnap.data() || {};
    const stamped = await stampNicWatermark(file.buffer, {
      nic: u.nic || 'UNVERIFIED-NIC',
      studentId: u.studentId || req.user.uid.slice(0, 10),
      paperTitle: paper.title,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('X-Watermark-Applied', 'nic-diagonal');
    res.setHeader('X-Pdf-Encrypted', stamped.encrypted ? 'aes256-nic' : 'watermark-only');
    res.setHeader('Content-Disposition', `attachment; filename="${paper.id}-${u.studentId || 'paper'}.pdf"`);
    res.send(stamped.bytes);
  } catch (err) {
    console.error('paper pdf error:', err);
    res.status(500).json({ error: 'Could not prepare your watermarked paper PDF.' });
  }
});

// Submit Exam Paper (Part I graded strictly server-side against paper_answer_keys!)
app.post('/api/papers/:id/submit', requireAuth, async (req, res) => {
  try {
    const paperId = req.params.id;
    const [pSnap, keySnap, uSnap, existingSnap] = await Promise.all([
      db.collection('papers').doc(paperId).get(),
      db.collection('paper_answer_keys').doc(paperId).get(),
      db.collection('users').doc(req.user.uid).get(),
      db.collection('submissions').where('paperId', '==', paperId).where('ownerId', '==', req.user.uid).limit(1).get(),
    ]);

    if (!pSnap.exists) return res.status(404).json({ error: 'Paper not found.' });
    if (!existingSnap.empty) {
      return res.status(409).json({ error: 'You already submitted this paper. Each paper can only be sent once.' });
    }
    const paper = pSnap.data();
    const user = uSnap.data() || {};
    const mcqAnswers = req.body?.mcqAnswers && typeof req.body.mcqAnswers === 'object' ? req.body.mcqAnswers : {};
    const partTwoPdfFileId = req.body?.partTwoPdfFileId ? String(req.body.partTwoPdfFileId).slice(0, 80) : undefined;

    // Server-side Part I MCQ grading
    let mcqScore = 0;
    const keys = keySnap.exists ? keySnap.data()?.answers || {} : {};
    const keyEntries = Object.entries(keys);
    if (keyEntries.length > 0) {
      let correct = 0;
      for (const [qId, correctIdx] of keyEntries) {
        if (Number(mcqAnswers[qId]) === Number(correctIdx)) correct += 1;
      }
      const maxMcq = Number(paper.mcqMaxMarks || 50);
      mcqScore = Number(((correct / keyEntries.length) * maxMcq).toFixed(2));
    }

    const subId = `sub_${paperId}_${req.user.uid.slice(0, 8)}_${crypto.randomBytes(2).toString('hex')}`;
    const blindCode = `ANON-${crypto.randomInt(1000, 9999)}`;
    const isPublicPaper = Boolean(paper.isPublicPaper);

    const submission = {
      id: subId,
      paperId,
      paperTitle: paper.title,
      subjectId: paper.subjectId,
      ownerId: req.user.uid,
      studentId: user.studentId || 'PENDING-ID',
      blindCode,
      districtId: user.districtId || 'colombo',
      centerId: user.centerId || 'c046',
      batchYear: user.batchYear || paper.batchYear || '2027',
      mcqAnswers,
      partTwoPdfFileId,
      status: isPublicPaper ? 'RELEASED' : 'SUBMITTED',
      claimStatus: isPublicPaper ? 'COMPLETED' : 'UNASSIGNED',
      mcqScore,
      partTwoScore: isPublicPaper ? 0 : undefined,
      totalScore: isPublicPaper ? mcqScore : undefined,
      percentage: isPublicPaper ? mcqScore : undefined,
      grade: isPublicPaper ? estimateAlGrade(mcqScore) : undefined,
      released: isPublicPaper,
      submittedAt: new Date().toISOString(),
      releasedAt: isPublicPaper ? new Date().toISOString() : undefined,
    };

    await db.collection('submissions').doc(subId).set(submission);
    res.json({
      ok: true,
      submission: {
        id: subId,
        blindCode,
        status: submission.status,
        released: isPublicPaper,
        mcqScore: isPublicPaper ? mcqScore : undefined,
        grade: isPublicPaper ? submission.grade : undefined,
      },
    });
  } catch (err) {
    console.error('paper submit error:', err);
    res.status(500).json({ error: 'Could not submit your paper.' });
  }
});

// Public Paper Rankings
app.get('/api/public-papers/:id/rankings', async (req, res) => {
  try {
    const snap = await db.collection('submissions').where('paperId', '==', req.params.id).where('released', '==', true).limit(100).get();
    const list = snap.docs.map((d) => d.data());
    const ranks = assignCompetitionRanks(list.map((s) => ({ id: s.id, score: Number(s.totalScore ?? s.mcqScore ?? 0) })));
    const ranked = list
      .map((s) => ({
        rank: ranks.get(s.id) || 1,
        studentId: s.studentId,
        districtId: s.districtId,
        batchYear: s.batchYear,
        score: s.totalScore ?? s.mcqScore ?? 0,
        grade: s.grade || estimateAlGrade(s.percentage || s.mcqScore || 0),
      }))
      .sort((a, b) => a.rank - b.rank)
      .slice(0, 50);
    res.json({ rankings: ranked });
  } catch (err) {
    console.error('rankings error:', err);
    res.status(500).json({ error: 'Could not load rankings.' });
  }
});

// Student Submissions & Marks Report
app.get('/api/submissions/mine', requireAuth, async (req, res) => {
  try {
    const snap = await db.collection('submissions').where('ownerId', '==', req.user.uid).get();
    const submissions = snap.docs.map((d) => {
      const s = d.data();
      if (!s.released) {
        return {
          id: s.id,
          paperId: s.paperId,
          paperTitle: s.paperTitle,
          subjectId: s.subjectId,
          blindCode: s.blindCode,
          status: s.status,
          released: false,
          submittedAt: s.submittedAt,
        };
      }
      const { claimedBy: _cb, claimedByEmail: _cbe, leaseExpiresAt: _le, ...safe } = s;
      return safe;
    });
    res.json({ submissions });
  } catch (err) {
    console.error('submissions mine error:', err);
    res.status(500).json({ error: 'Could not load your submissions.' });
  }
});

app.get('/api/reports/pdf', requireAuth, async (req, res) => {
  try {
    const [uSnap, sSnap] = await Promise.all([
      db.collection('users').doc(req.user.uid).get(),
      db.collection('submissions').where('ownerId', '==', req.user.uid).get(),
    ]);
    const releasedSubs = sSnap.docs
      .map((d) => d.data())
      .filter((s) => s.released === true)
      .map(({ claimedBy: _cb, claimedByEmail: _cbe, leaseExpiresAt: _le, ...safe }) => safe);
    const pdf = await generateReportCardPdf(uSnap.data() || req.user, releasedSubs);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="Meridian_Marks_Report.pdf"');
    res.send(pdf);
  } catch (err) {
    console.error('report pdf error:', err);
    res.status(500).json({ error: 'Could not generate report PDF.' });
  }
});

// Mark-correction appeal ticket
app.post('/api/regrades', requireAuth, async (req, res) => {
  try {
    const { paperId, submissionId, questionRef, reason } = req.body || {};
    if (!paperId || !submissionId || !reason) {
      return res.status(400).json({ error: 'Paper, submission, and reason are required.' });
    }
    const uSnap = await db.collection('users').doc(req.user.uid).get();
    const pSnap = await db.collection('papers').doc(String(paperId)).get();
    const id = `rg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const ticket = {
      id,
      ownerId: req.user.uid,
      studentId: uSnap.data()?.studentId || 'PENDING',
      paperId: String(paperId),
      paperTitle: pSnap.data()?.title || String(paperId),
      submissionId: String(submissionId),
      questionRef: String(questionRef || 'General').slice(0, 60),
      reason: String(reason).slice(0, 1200),
      status: 'OPEN',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await db.collection('regrade_tickets').doc(id).set(ticket);
    res.json({ ok: true, ticket });
  } catch (err) {
    console.error('regrade error:', err);
    res.status(500).json({ error: 'Could not submit your appeal.' });
  }
});

// Bank-Slip Upload for Monthly Unlock
app.post('/api/payments/slip', requireAuth, async (req, res) => {
  try {
    const { courseId, courseTitle, monthKey, amountLkr, bankName, branch, reference, slipFileId } = req.body || {};
    if (!courseId || !monthKey || !amountLkr) {
      return res.status(400).json({ error: 'Course, month, and amount are required.' });
    }
    const uSnap = await db.collection('users').doc(req.user.uid).get();
    const u = uSnap.data() || {};
    const id = `slp_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
    const slip = {
      id,
      ownerId: req.user.uid,
      studentId: u.studentId || 'PENDING',
      studentName: u.displayName || req.user.name,
      courseId: String(courseId),
      courseTitle: String(courseTitle || courseId),
      monthKey: String(monthKey),
      amountLkr: Number(amountLkr),
      bankName: String(bankName || 'Bank Transfer'),
      branch: String(branch || ''),
      reference: String(reference || u.studentId || req.user.email),
      slipFileId: slipFileId ? String(slipFileId) : undefined,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    const enrollId = `${req.user.uid}_${courseId}_${monthKey}`.replace(/[^a-zA-Z0-9_-]/g, '_');
    const batch = db.batch();
    batch.set(db.collection('payment_slips').doc(id), slip);
    batch.set(db.collection('enrollments').doc(enrollId), {
      id: enrollId,
      ownerId: req.user.uid,
      courseId: String(courseId),
      monthKey: String(monthKey),
      status: 'PENDING',
      source: 'BANK_SLIP',
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    await batch.commit();
    res.json({ ok: true, slip });
  } catch (err) {
    console.error('slip submit error:', err);
    res.status(500).json({ error: 'Could not submit bank slip.' });
  }
});

// Student Invoices & Receipts PDF
app.get('/api/payments/invoices', requireAuth, async (req, res) => {
  try {
    const snap = await db.collection('invoices').where('ownerId', '==', req.user.uid).get();
    res.json({ invoices: snap.docs.map((d) => d.data()) });
  } catch {
    res.json({ invoices: [] });
  }
});

app.get('/api/invoices/:id/pdf', requireAuth, async (req, res) => {
  try {
    const snap = await db.collection('invoices').doc(req.params.id).get();
    if (!snap.exists) return res.status(404).json({ error: 'Invoice not found.' });
    const inv = snap.data();
    if (inv.ownerId && inv.ownerId !== req.user.uid) {
      const staff = await db.collection('staff_roles').doc(req.user.uid).get();
      if (!staff.exists || !staff.data()?.active) return res.status(403).json({ error: 'Forbidden.' });
    }
    const pdf = await generateInvoicePdf(inv);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${inv.invoiceNumber || 'invoice'}.pdf"`);
    res.send(pdf);
  } catch (err) {
    console.error('invoice pdf error:', err);
    res.status(500).json({ error: 'Could not generate invoice PDF.' });
  }
});

// Tute Dispatches
app.get('/api/tutes', requireAuth, async (req, res) => {
  const snap = await db.collection('tute_dispatches').where('ownerId', '==', req.user.uid).get();
  res.json({ dispatches: snap.docs.map((d) => d.data()) });
});

app.post('/api/tutes/:id/confirm', requireAuth, async (req, res) => {
  const ref = db.collection('tute_dispatches').doc(req.params.id);
  const snap = await ref.get();
  if (!snap.exists || snap.data()?.ownerId !== req.user.uid) {
    return res.status(404).json({ error: 'Dispatch not found.' });
  }
  await ref.set({ status: 'CONFIRMED', updatedAt: new Date().toISOString() }, { merge: true });
  res.json({ ok: true });
});

// Auth Form Runner & Atomic Seat Cap
app.get('/api/forms', requireAuth, async (_req, res) => {
  const snap = await db.collection('forms').where('active', '==', true).limit(50).get();
  const custom = snap.docs.map((d) => d.data());
  const slugs = new Set(custom.map((f) => f.slug));
  const combined = [...custom, ...BUILT_IN_FORM_TEMPLATES.filter((t) => !slugs.has(t.slug))];
  res.json({ forms: combined });
});

app.post('/api/forms/:slug/submit', requireAuth, async (req, res) => {
  try {
    const slug = String(req.params.slug || '').slice(0, 80);
    const snap = await db.collection('forms').where('slug', '==', slug).limit(1).get();
    const form = !snap.empty ? snap.docs[0].data() : BUILT_IN_FORM_TEMPLATES.find((t) => t.slug === slug);
    if (!form) return res.status(404).json({ error: 'Form not found.' });

    const id = `fr_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
    const record = {
      id,
      formId: form.id,
      formTitle: form.title,
      ownerId: req.user.uid,
      respondentEmail: req.user.email,
      answers: req.body?.answers && typeof req.body.answers === 'object' ? req.body.answers : {},
      status: 'NEW',
      submittedAt: new Date().toISOString(),
    };
    await db.collection('form_responses').doc(id).set(record);
    await writeAuditLog(db, req.user, 'FORM_SUBMIT', `form_responses/${id}`, `Submitted ${form.title}`);
    res.json({ ok: true, id });
  } catch (err) {
    console.error('form submit error:', err);
    res.status(500).json({ error: 'Could not submit form.' });
  }
});

// Messages & Support Chat
app.get('/api/messages', requireAuth, async (req, res) => {
  const [sentSnap, recSnap, annSnap] = await Promise.all([
    db.collection('messages').where('senderUid', '==', req.user.uid).limit(50).get(),
    db.collection('messages').where('recipientUid', '==', req.user.uid).limit(50).get(),
    db.collection('messages').where('channel', '==', 'ANNOUNCEMENT').limit(20).get(),
  ]);
  const map = new Map();
  [...sentSnap.docs, ...recSnap.docs, ...annSnap.docs].forEach((d) => map.set(d.id, d.data()));
  const messages = [...map.values()].sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  res.json({ messages });
});

app.post('/api/messages', requireAuth, async (req, res) => {
  const { subject, body, threadId } = req.body || {};
  if (!body || !String(body).trim()) return res.status(400).json({ error: 'Message cannot be empty.' });
  const id = `msg_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
  const msg = {
    id,
    threadId: threadId ? String(threadId).slice(0, 80) : `thr_${req.user.uid}`,
    channel: 'CHAT',
    senderUid: req.user.uid,
    senderName: req.user.name,
    senderEmail: req.user.email,
    recipientUid: 'support',
    subject: String(subject || 'Student Inquiry').slice(0, 160),
    body: String(body).slice(0, 4000),
    status: 'SENT',
    createdAt: new Date().toISOString(),
  };
  await db.collection('messages').doc(id).set(msg);
  res.json({ ok: true, message: msg });
});

// Rewards Redeem (atomic transaction)
app.post('/api/rewards/redeem', requireAuth, async (req, res) => {
  try {
    const item = REWARD_CATALOG.find((r) => r.id === req.body?.itemId);
    if (!item) return res.status(404).json({ error: 'Reward item not found.' });
    const userRef = db.collection('users').doc(req.user.uid);
    const out = await db.runTransaction(async (tx) => {
      const uSnap = await tx.get(userRef);
      const pts = Number(uSnap.data()?.rewardPoints || 0);
      if (pts < item.costPoints) {
        throw new Error(`You need ${item.costPoints} points (you currently have ${pts}).`);
      }
      const nextPts = pts - item.costPoints;
      tx.update(userRef, { rewardPoints: nextPts, updatedAt: new Date().toISOString() });
      const txId = `rew_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;
      tx.set(db.collection('reward_orders').doc(txId), {
        id: txId,
        ownerId: req.user.uid,
        itemId: item.id,
        itemTitle: item.title,
        costPoints: item.costPoints,
        status: 'ORDERED',
        createdAt: new Date().toISOString(),
      });
      return nextPts;
    });
    res.json({ ok: true, rewardPoints: out });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Could not redeem reward.' });
  }
});

// Static SPA assets & fallback
const distDir = path.join(rootDir, 'dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir, { maxAge: '1h' }));
  app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API route not found.' });
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.K_SERVICE ? '0.0.0.0' : '127.0.0.1';
app.listen(PORT, HOST, () => {
  console.log(`Meridian Academy running at http://localhost:${PORT}`);
});
