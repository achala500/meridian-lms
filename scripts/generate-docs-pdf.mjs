import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { PDFDocument, StandardFonts, rgb } = require(
  path.resolve('apps/meridian-ops/node_modules/pdf-lib')
);

async function buildDocsPdf() {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const ink = rgb(0.06, 0.08, 0.14);
  const muted = rgb(0.36, 0.4, 0.48);
  const mint = rgb(0.08, 0.68, 0.46);
  const bg = rgb(0.95, 0.96, 0.97);

  const pagesContent = [
    {
      kicker: 'MERIDIAN ACADEMY · OFFICIAL HANDBOOK',
      title: 'Platform Architecture & Operations Guide',
      sections: [
        ['1. Dual-Service Design', 'Meridian Academy separates the student-facing portal (meridian-app) from the staff operations console (meridian-ops). Both services run on isolated origins and share a single hardened database and authentication layer.'],
        ['2. Island-Wide Coverage', 'Supports G.C.E. A/L (Physical, Bio, Technology, Commerce, Arts), G.C.E. O/L, Edexcel, and Cambridge curricula across 9 provinces, 25 districts, 46 exam centers (c001-c046), and 7 international student hubs.'],
        ['3. Visual Language', 'Student app blends clean light and dark themes with Sinhala/English switching. Staff ops blends Synetica Light (#EDEDED / #FFFFFF / #76FB91 / #000000) and Fend Obsidian Dark (#090B16 / #121626 / #53F2C4 / #D98A3C). All interfaces use monochrome line icons with zero emojis.'],
        ['4. Plain-Language Policy', 'Every screen avoids jargon and technical labels so students, parents, teachers, and invigilators can navigate exams, slips, and hall passes with confidence.'],
      ],
    },
    {
      kicker: 'EXAM INTEGRITY & MARKING',
      title: 'Paper Lifecycle, Blind Grading & Payroll',
      sections: [
        ['Paper Modes & States', 'Supports NORMAL, SPLIT, ALT_SESSION, and COMBINED_SPLIT papers moving through DRAFT -> SCHEDULED -> OPENING_SOON -> LIVE -> CLOSED -> MARKING -> QA_AUDIT -> RELEASED -> REGRADE_OPEN.'],
        ['Protected Part I MCQ Grading', 'Official answer keys are stored solely inside paper_answer_keys, inaccessible to browser clients. Student answers are graded server-side upon submission.'],
        ['Atomic Zero Double-Marking', 'Part II handwritten PDFs are queued anonymously (ANON-* codes). Claiming a script creates a 45-minute transactional lease so no two panelists mark the same paper.'],
        ['Marker Payroll Ledger', 'Each submitted rubric grade records a LKR payout entry in marker_payout_ledger (PENDING_QA -> APPROVED -> PAID). Directors approve, and Super Admins settle via Hold-to-Confirm.'],
        ['Staged Release & Z-Scores', 'Releasing a paper requires X-Confirm-Hold confirmation and computes mean, standard deviation, Z-score, Island/District/Center/Class tie ranks, and Reward Points.'],
      ],
    },
    {
      kicker: 'IDENTITY, SECURITY & FORMS',
      title: 'Signed QR Passes, Form Studio & Quick Start',
      sections: [
        ['5-Step Verification & ID Card', 'Students verify Mobile, Email, Portrait Photo, NIC, and Location (5/5 · 100%). Approved cards embed an Ed25519-signed MRD1 QR code, Student ID, and Code128 barcode exportable at 300 DPI.'],
        ['Offline Hall Gate Scanner', 'Hall invigilators cache the public signing key and paid roster before an exam. Gate scanning verifies cryptographic signatures offline via WebCrypto Ed25519 and syncs scans when back online.'],
        ['File & Export Safety', 'All uploaded PDFs, slips, and NIC images are checked for magic bytes, SHA-256 hashed, capped at 14 MB, and exam downloads are watermarked with the student NIC. CSV exports neutralize formula injection (CWE-1236).'],
        ['Form Studio & CRM Suite', 'Multi-page conditional forms include Sri Lankan NIC, +94 phone, file upload, signature pad, and center slot picker blocks. Staff tools include Kanban board, Calendar (Day/Week/Month/Year), Unified Email/Chat, Bank Slips, and 3-Zone Invoice Builder.'],
        ['Owner Quick Start', 'Sign in to meridian-ops with the owner Google account, open Roles & Audit, and click Seed Pilot Sandbox to populate sample courses, exams, scripts, and bank slips. Use Hold to Wipe Sandbox before going live.'],
      ],
    },
  ];

  for (let i = 0; i < pagesContent.length; i++) {
    const spec = pagesContent[i];
    const page = pdfDoc.addPage([595.28, 841.89]);
    const { width, height } = page.getSize();

    // Header band
    page.drawRectangle({ x: 0, y: height - 110, width, height: 110, color: rgb(0.04, 0.05, 0.09) });
    page.drawRectangle({ x: 0, y: height - 114, width, height: 4, color: mint });
    page.drawText(spec.kicker, { x: 48, y: height - 48, size: 9, font: bold, color: mint });
    page.drawText(spec.title, { x: 48, y: height - 80, size: 21, font: bold, color: rgb(1, 1, 1) });

    let y = height - 155;
    for (const [heading, body] of spec.sections) {
      page.drawRectangle({ x: 44, y: y - 76, width: width - 88, height: 92, color: bg, borderColor: rgb(0.86, 0.88, 0.9), borderWidth: 0.75 });
      page.drawText(heading, { x: 60, y: y - 2, size: 12, font: bold, color: ink });

      const words = body.split(' ');
      let line = '';
      let ly = y - 22;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(test, 10) > width - 120) {
          page.drawText(line, { x: 60, y: ly, size: 10, font, color: muted });
          line = word;
          ly -= 14;
        } else {
          line = test;
        }
      }
      if (line) page.drawText(line, { x: 60, y: ly, size: 10, font, color: muted });
      y -= 114;
    }

    page.drawText(`Meridian Academy Documentation · Page ${i + 1} of ${pagesContent.length}`, {
      x: 48,
      y: 34,
      size: 8.5,
      font,
      color: muted,
    });
  }

  const bytes = await pdfDoc.save();
  const targets = [
    'docs/Meridian_Academy_Documentation.pdf',
    'apps/meridian-app/public/docs/Meridian_Academy_Documentation.pdf',
    'apps/meridian-ops/public/docs/Meridian_Academy_Documentation.pdf',
  ];
  for (const rel of targets) {
    fs.mkdirSync(path.dirname(rel), { recursive: true });
    fs.writeFileSync(rel, bytes);
    console.log(`Wrote ${rel} (${bytes.length} bytes)`);
  }
}

buildDocsPdf().catch((err) => {
  console.error(err);
  process.exit(1);
});
