import { generateSamplePaperPdf } from './pdfEngine.mjs';

const SANDBOX_TAG = 'pilot_sandbox_v1';

export async function seedPilotSandbox(db, storage, actor) {
  const now = new Date();
  const inTwoHours = new Date(now.getTime() + 2 * 60 * 60 * 1000).toISOString();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  // Generate a real sample PDF file once in StorageAdapter
  const pdfBytes = await generateSamplePaperPdf({
    title: 'Pilot Model Paper 08 — Mechanics & Waves',
    subjectName: 'Physics (G.C.E. A/L)',
    batchYear: '2027',
  });
  const masterPdf = await storage.saveFile({
    buffer: pdfBytes,
    fileName: 'physics-paper-08-master.pdf',
    ownerId: actor.uid,
    purpose: 'paper_master',
    allowedMimes: ['application/pdf'],
  });

  const sampleScript = await storage.saveFile({
    buffer: pdfBytes,
    fileName: 'anon-script-sample.pdf',
    ownerId: actor.uid,
    purpose: 'essay_script',
    allowedMimes: ['application/pdf'],
  });

  const courses = [
    {
      id: 'sbx-course-phy-27',
      title: '2027 A/L Physics — Full Paper Class',
      titleSi: '2027 උ.පෙළ භෞතික විද්‍යාව — ප්‍රශ්න පත්‍ර පන්තිය',
      subjectId: 'physics',
      curriculum: 'SL_AL',
      batchYear: '2027',
      teacherName: 'Dr. Rohan Perera',
      teacherRole: 'Subject Lead — Physics',
      classType: 'PAPER',
      deliveryMode: 'HYBRID',
      monthlyFeeLkr: 2500,
      bundleFeeLkr: 1500,
      isFree: false,
      isPublic: true,
      published: true,
      summary: 'Weekly Part I MCQ + Part II handwritten essay scripts marked by our panel with full Z-score and center rankings.',
      telegramHandle: '@MeridianPhysics27',
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString(),
    },
    {
      id: 'sbx-course-cmt-27',
      title: '2027 A/L Combined Maths — Theory & Drills',
      titleSi: '2027 සංයුක්ත ගණිතය — සිද්ධාන්ත පන්තිය',
      subjectId: 'combined-maths',
      curriculum: 'SL_AL',
      batchYear: '2027',
      teacherName: 'Prof. M. De Silva',
      teacherRole: 'Subject Lead — Combined Maths',
      classType: 'THEORY',
      deliveryMode: 'HYBRID',
      monthlyFeeLkr: 3500,
      bundleFeeLkr: 2200,
      isFree: false,
      isPublic: true,
      published: true,
      summary: 'Pure and Applied maths modules with timed drill papers and weekly discussion recordings.',
      telegramHandle: '@MeridianMaths27',
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString(),
    },
    {
      id: 'sbx-course-bio-free',
      title: '2028 A/L Biology — Open Revision Module',
      titleSi: '2028 ජීව විද්‍යාව — නොමිලේ පුනරීක්ෂණ',
      subjectId: 'biology',
      curriculum: 'SL_AL',
      batchYear: '2028',
      teacherName: 'Dr. Nisansala Jayawardena',
      teacherRole: 'Subject Lead — Biology',
      classType: 'REVISION',
      deliveryMode: 'ONLINE',
      monthlyFeeLkr: 0,
      bundleFeeLkr: 0,
      isFree: true,
      isPublic: true,
      published: true,
      summary: 'Free foundational Cell Biology & Genetics revision sessions open to every registered student.',
      telegramHandle: '@MeridianBio28',
      sandboxTag: SANDBOX_TAG,
      updatedAt: now.toISOString(),
    },
  ];

  const batch = db.batch();
  for (const c of courses) batch.set(db.collection('courses').doc(c.id), c);

  // Pilot live paper + marking queue paper
  batch.set(db.collection('papers').doc('sbx-paper-phy-08'), {
    id: 'sbx-paper-phy-08',
    courseId: 'sbx-course-phy-27',
    subjectId: 'physics',
    title: 'Physics Model Paper 08 — Mechanics & Waves',
    titleSi: 'භෞතික විද්‍යාව ආදර්ශ ප්‍රශ්න පත්‍රය 08',
    mode: 'COMBINED_SPLIT',
    status: 'LIVE',
    isPublicPaper: false,
    isPublic: true,
    monthKey,
    batchYear: '2027',
    durationMinutes: 180,
    mcqCount: 5,
    mcqMaxMarks: 50,
    partTwoMaxMarks: 50,
    markerRateLkr: 150,
    opensAt: oneHourAgo,
    closesAt: inTwoHours,
    sessions: [
      { id: 's1', label: 'MCQ Session 1', opensAt: oneHourAgo, closesAt: inTwoHours },
      { id: 's2', label: 'Part II Essay Upload', opensAt: oneHourAgo, closesAt: inTwoHours },
    ],
    rubric: [
      { id: 'r1', label: 'Q1 (a) Law & Definitions', maxMarks: 10, criteria: 'Clear statement in terms of rate of change of momentum.' },
      { id: 'r2', label: 'Q1 (b) Calculations & Units', maxMarks: 15, criteria: 'F = ma = 6 N; s = 24 m with correct SI units.' },
      { id: 'r3', label: 'Q2 Diagram & Method', maxMarks: 25, criteria: 'Labelled diagram and coherent error reduction steps.' },
    ],
    mcqQuestions: [
      { id: 'q1', number: 1, subjectId: 'physics', prompt: 'Uniform acceleration of 2 m s^-2 from rest for 5 s covers:', options: ['10 m', '15 m', '20 m', '25 m', '50 m'] },
      { id: 'q2', number: 2, subjectId: 'physics', prompt: '6 ohm and 3 ohm in parallel across 6 V draws:', options: ['1 A', '2 A', '3 A', '4 A', '6 A'] },
      { id: 'q3', number: 3, subjectId: 'physics', prompt: 'SI unit of impulse is equivalent to:', options: ['N m', 'kg m s^-1', 'J s^-1', 'kg m s^-2', 'Pa'] },
      { id: 'q4', number: 4, subjectId: 'physics', prompt: 'Speed of sound in dry air at room temperature is near:', options: ['140 m/s', '240 m/s', '340 m/s', '540 m/s', '1480 m/s'] },
      { id: 'q5', number: 5, subjectId: 'physics', prompt: 'A convex lens forms a real inverted image same size at:', options: ['f', '1.5f', '2f', '3f', 'infinity'] },
    ],
    masterPdfFileId: masterPdf.fileId,
    masterPdfSiFileId: masterPdf.fileId,
    createdBy: actor.uid,
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString(),
  });

  // Server-only MCQ keys (never readable from browser!)
  batch.set(db.collection('paper_answer_keys').doc('sbx-paper-phy-08'), {
    paperId: 'sbx-paper-phy-08',
    answers: { q1: 3, q2: 2, q3: 1, q4: 2, q5: 2 },
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString(),
  });

  // Public Free MCQ paper
  batch.set(db.collection('papers').doc('sbx-paper-public-1'), {
    id: 'sbx-paper-public-1',
    courseId: 'sbx-course-bio-free',
    subjectId: 'physics',
    title: 'All-Island Open Warmup MCQ 01',
    titleSi: 'සමස්ත ලංකා විවෘත MCQ 01',
    mode: 'NORMAL',
    status: 'LIVE',
    isPublicPaper: true,
    isPublic: true,
    monthKey,
    batchYear: '2027',
    durationMinutes: 30,
    mcqCount: 5,
    mcqMaxMarks: 100,
    partTwoMaxMarks: 0,
    markerRateLkr: 0,
    opensAt: oneHourAgo,
    closesAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    sessions: [{ id: 'pub1', label: 'Open Window', opensAt: oneHourAgo, closesAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString() }],
    rubric: [],
    mcqQuestions: [
      { id: 'p1', number: 1, subjectId: 'physics', prompt: 'Dimensional formula for force is:', options: ['MLT^-1', 'MLT^-2', 'ML^2T^-2', 'M^-1LT^-2', 'LT^-2'] },
      { id: 'p2', number: 2, subjectId: 'physics', prompt: 'Work done is zero when angle between force and displacement is:', options: ['0 deg', '45 deg', '60 deg', '90 deg', '180 deg'] },
      { id: 'p3', number: 3, subjectId: 'physics', prompt: 'Light bends toward the normal when passing from:', options: ['Glass to air', 'Water to air', 'Air to glass', 'Diamond to water', 'Glass to water'] },
      { id: 'p4', number: 4, subjectId: 'physics', prompt: 'Which quantity is a scalar?', options: ['Velocity', 'Impulse', 'Torque', 'Electric potential', 'Momentum'] },
      { id: 'p5', number: 5, subjectId: 'physics', prompt: 'Frequency of a wave with period 0.02 s is:', options: ['2 Hz', '5 Hz', '20 Hz', '50 Hz', '200 Hz'] },
    ],
    createdBy: actor.uid,
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString(),
  });
  batch.set(db.collection('paper_answer_keys').doc('sbx-paper-public-1'), {
    paperId: 'sbx-paper-public-1',
    answers: { p1: 1, p2: 3, p3: 2, p4: 3, p5: 3 },
    sandboxTag: SANDBOX_TAG,
    updatedAt: now.toISOString(),
  });

  // 4 unassigned Part II scripts ready to test Atomic Marking Lease Lock + Payroll!
  const sampleSubs = [
    { id: 'sbx-sub-1', blindCode: 'ANON-1041', districtId: 'colombo', centerId: 'c001', mcqScore: 42 },
    { id: 'sbx-sub-2', blindCode: 'ANON-1042', districtId: 'kandy', centerId: 'c003', mcqScore: 38 },
    { id: 'sbx-sub-3', blindCode: 'ANON-1043', districtId: 'galle', centerId: 'c006', mcqScore: 46 },
    { id: 'sbx-sub-4', blindCode: 'ANON-1044', districtId: 'kurunegala', centerId: 'c002', mcqScore: 34 },
  ];
  for (const s of sampleSubs) {
    batch.set(db.collection('submissions').doc(s.id), {
      id: s.id,
      paperId: 'sbx-paper-phy-08',
      paperTitle: 'Physics Model Paper 08 — Mechanics & Waves',
      subjectId: 'physics',
      ownerId: `pilot-student-${s.blindCode}`,
      studentId: `MRD-27-PHY-${s.blindCode.slice(-4)}`,
      blindCode: s.blindCode,
      districtId: s.districtId,
      centerId: s.centerId,
      batchYear: '2027',
      mcqAnswers: { q1: 3, q2: 2 },
      partTwoPdfFileId: sampleScript.fileId,
      status: 'SUBMITTED',
      claimStatus: 'UNASSIGNED',
      mcqScore: s.mcqScore,
      released: false,
      sandboxTag: SANDBOX_TAG,
      submittedAt: now.toISOString(),
    });
  }

  // Sample board cards for Kanban
  const cards = [
    { id: 'sbx-b1', title: 'Print Paper 09 — Southern halls', column: 'TO_DO', category: 'PAPER', priority: 'HIGH', assigneeName: 'Galle Head', dueDate: '2026-12-26', tags: ['Print', 'Galle'], order: 1 },
    { id: 'sbx-b2', title: 'Grade Paper 08 Part II scripts', column: 'IN_PROGRESS', category: 'MARKING', priority: 'URGENT', assigneeName: 'Physics Panel', dueDate: '2026-12-24', tags: ['4 Scripts', 'LKR 150'], order: 1 },
    { id: 'sbx-b3', title: 'Review pending NIC cards', column: 'IN_REVIEW', category: 'NIC', priority: 'MEDIUM', assigneeName: 'Ops Desk', dueDate: '2026-12-23', tags: ['Verification'], order: 1 },
    { id: 'sbx-b4', title: 'Dispatch Speed Post pack — Kandy', column: 'DONE', category: 'TUTE', priority: 'LOW', assigneeName: 'Logistics', dueDate: '2026-12-22', tags: ['Dispatched'], order: 1 },
  ];
  for (const card of cards) {
    batch.set(db.collection('board_cards').doc(card.id), { ...card, sandboxTag: SANDBOX_TAG, updatedAt: now.toISOString() });
  }

  // Sample calendar events
  const events = [
    { id: 'sbx-e1', title: '2027 Physics Paper 08 — Live Window', category: 'PAPER', startsAt: oneHourAgo, endsAt: inTwoHours, batchYear: '2027', subjectId: 'physics', centerId: 'c001', scope: 'public', isPublic: true },
    { id: 'sbx-e2', title: 'Combined Maths Discussion (Online)', category: 'CLASS', startsAt: new Date(now.getTime() + 4 * 60 * 60 * 1000).toISOString(), endsAt: new Date(now.getTime() + 6 * 60 * 60 * 1000).toISOString(), batchYear: '2027', subjectId: 'combined-maths', centerId: 'c046', scope: 'public', isPublic: true },
    { id: 'sbx-e3', title: 'Marker QA Calibration Call', category: 'OPS', startsAt: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(), endsAt: new Date(now.getTime() + 25 * 60 * 60 * 1000).toISOString(), scope: 'shared', isPublic: false },
  ];
  for (const ev of events) {
    batch.set(db.collection('calendar_events').doc(ev.id), { ...ev, sandboxTag: SANDBOX_TAG });
  }

  // Sample invoice
  batch.set(db.collection('invoices').doc('sbx-inv-1'), {
    id: 'sbx-inv-1',
    invoiceNumber: 'INV-2026-0108',
    kind: 'STUDENT_FEE',
    recipientName: 'Pilot Student — Colombo',
    recipientEmail: 'pilot@example.lk',
    recipientRef: 'MRD-27-PHY-1041',
    lineItems: [
      { id: 'li1', description: '2027 A/L Physics Paper Class (Dec)', quantity: 1, unitPriceLkr: 2500 },
      { id: 'li2', description: 'Speed Post Printed Pack', quantity: 1, unitPriceLkr: 300 },
    ],
    subtotalLkr: 2800,
    discountLkr: 300,
    totalLkr: 2500,
    status: 'PAID',
    dueDate: '2026-12-31',
    bankDetails: 'Bank of Ceylon · Nugegoda Branch · Acc 0084920112',
    sandboxTag: SANDBOX_TAG,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });

  // Sample bank slip in approval queue
  batch.set(db.collection('payment_slips').doc('sbx-slip-1'), {
    id: 'sbx-slip-1',
    ownerId: 'pilot-student-ANON-1041',
    studentId: 'MRD-27-PHY-1041',
    studentName: 'Kavinda Perera (Pilot)',
    courseId: 'sbx-course-phy-27',
    courseTitle: '2027 A/L Physics — Full Paper Class',
    monthKey,
    amountLkr: 2500,
    bankName: "People's Bank",
    branch: 'Nugegoda',
    reference: 'MRD-27-PHY-1041',
    status: 'PENDING',
    sandboxTag: SANDBOX_TAG,
    createdAt: now.toISOString(),
  });

  await batch.commit();
  return { seeded: true, tag: SANDBOX_TAG, scripts: sampleSubs.length, courses: courses.length };
}

export async function wipePilotSandbox(db) {
  const collections = [
    'courses',
    'papers',
    'paper_answer_keys',
    'submissions',
    'marker_payout_ledger',
    'board_cards',
    'calendar_events',
    'invoices',
    'payment_slips',
  ];
  let deleted = 0;
  for (const col of collections) {
    const snap = await db.collection(col).where('sandboxTag', '==', SANDBOX_TAG).get();
    if (!snap.empty) {
      const batch = db.batch();
      snap.forEach((doc) => {
        batch.delete(doc.ref);
        deleted += 1;
      });
      await batch.commit();
    }
  }
  return { wiped: true, deleted };
}
