import { PDFDocument, rgb, degrees, StandardFonts } from 'pdf-lib';
import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

function safeAscii(str) {
  return String(str || '').replace(/[^\x20-\x7E]/g, ' ');
}

/**
 * Stamp diagonal student NIC + Student ID + timestamp watermark on every page of a paper PDF.
 * Attempts qpdf AES-256 user-password lock (password = exact NIC) when qpdf binary is available.
 */
export async function stampNicWatermark(pdfBytes, { nic, studentId, paperTitle }) {
  const doc = await PDFDocument.load(pdfBytes, { ignoreEncryption: true });
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const stamp = `${safeAscii(nic || studentId)}  •  ${safeAscii(studentId || 'MERIDIAN')}  •  ${new Date().toISOString().slice(0, 16).replace('T', ' ')}Z`;
  const cleanStamp = stamp.replace(/[^\x20-\x7E]/g, '|');

  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    for (let y = 110; y < height; y += 220) {
      page.drawText(cleanStamp, {
        x: 38,
        y,
        size: 13,
        font,
        color: rgb(0.45, 0.48, 0.55),
        opacity: 0.22,
        rotate: degrees(28),
      });
    }
    page.drawText(`Licensed to ${safeAscii(studentId)} (${safeAscii(nic)}) | ${safeAscii(paperTitle || 'Meridian Paper')}`, {
      x: 24,
      y: 16,
      size: 7.5,
      font: regular,
      color: rgb(0.4, 0.44, 0.52),
      opacity: 0.7,
    });
  }

  doc.setTitle(safeAscii(paperTitle || 'Meridian Academy Paper'));
  doc.setSubject(`Issued to ${safeAscii(studentId)}`);
  doc.setCreator('Meridian Academy');

  let outBytes = Buffer.from(await doc.save());
  let encrypted = false;

  if (nic && /^[0-9]{9}[VXvx]|[0-9]{12}$/.test(String(nic).trim())) {
    const tmpDir = os.tmpdir();
    const id = crypto.randomBytes(6).toString('hex');
    const inPath = path.join(tmpDir, `mrd_in_${id}.pdf`);
    const outPath = path.join(tmpDir, `mrd_out_${id}.pdf`);
    try {
      await fs.writeFile(inPath, outBytes);
      const pw = String(nic).trim().toUpperCase();
      await execFileAsync('qpdf', ['--encrypt', pw, `${pw}_M`, '256', '--', inPath, outPath]);
      outBytes = await fs.readFile(outPath);
      encrypted = true;
    } catch {
      // qpdf not installed on runtime image; diagonal NIC watermark remains embedded on every page
    } finally {
      await fs.rm(inPath, { force: true }).catch(() => {});
      await fs.rm(outPath, { force: true }).catch(() => {});
    }
  }

  return { bytes: outBytes, encrypted };
}

export async function generateSamplePaperPdf({ title, subjectName, batchYear }) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);

  const page = doc.addPage([595.28, 841.89]);
  page.drawRectangle({ x: 0, y: 760, width: 595.28, height: 81.89, color: rgb(0.05, 0.08, 0.16) });
  page.drawText('MERIDIAN ACADEMY — EXAMINATION PAPER', { x: 40, y: 805, size: 14, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`${safeAscii(subjectName)} | Batch ${safeAscii(batchYear)} | ${safeAscii(title)}`, { x: 40, y: 782, size: 10, font: reg, color: rgb(0.46, 0.98, 0.57) });

  page.drawText('Instructions', { x: 40, y: 720, size: 12, font: bold, color: rgb(0.09, 0.12, 0.18) });
  page.drawText('1. Answer Part I (5-choice MCQs) directly inside your online exam window.', { x: 40, y: 698, size: 10, font: reg });
  page.drawText('2. Write Part II Structured & Essay answers clearly on A4 sheets.', { x: 40, y: 680, size: 10, font: reg });
  page.drawText('3. Scan as a single PDF and upload before the closing countdown reaches 00:00.', { x: 40, y: 662, size: 10, font: reg });

  page.drawLine({ start: { x: 40, y: 640 }, end: { x: 555, y: 640 }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
  page.drawText('Part II — Sample Structured & Essay Prompt', { x: 40, y: 612, size: 12, font: bold });
  page.drawText('Q1. (a) State Newton’s second law of motion in terms of momentum. (10 marks)', { x: 40, y: 584, size: 10.5, font: reg });
  page.drawText('    (b) A 2.0 kg trolley accelerates uniformly from rest to 12 m/s in 4.0 s.', { x: 40, y: 562, size: 10.5, font: reg });
  page.drawText('        Calculate the net force acting on the trolley and distance covered. (15 marks)', { x: 40, y: 544, size: 10.5, font: reg });
  page.drawText('Q2. Draw a labelled diagram and explain your experimental method clearly. (25 marks)', { x: 40, y: 510, size: 10.5, font: reg });

  return Buffer.from(await doc.save());
}

export async function generateInvoicePdf(invoice) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);

  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 96.89, color: rgb(0.06, 0.08, 0.14) });
  page.drawText('MERIDIAN ACADEMY', { x: 42, y: 800, size: 18, font: bold, color: rgb(1, 1, 1) });
  page.drawText(safeAscii(invoice.kind === 'MARKER_PAYOUT' ? 'MARKER PAYOUT STATEMENT' : 'OFFICIAL FEE INVOICE / RECEIPT'), {
    x: 42, y: 778, size: 9.5, font: bold, color: rgb(0.46, 0.98, 0.57),
  });
  page.drawText(`#${safeAscii(invoice.invoiceNumber)}`, { x: 420, y: 800, size: 14, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`Status: ${safeAscii(invoice.status)}`, { x: 420, y: 778, size: 10, font: reg, color: rgb(0.85, 0.88, 0.95) });

  page.drawText('Billed To / Payee', { x: 42, y: 706, size: 9, font: bold, color: rgb(0.45, 0.48, 0.55) });
  page.drawText(safeAscii(invoice.recipientName), { x: 42, y: 688, size: 13, font: bold });
  page.drawText(safeAscii(invoice.recipientEmail), { x: 42, y: 672, size: 10, font: reg, color: rgb(0.35, 0.38, 0.45) });
  if (invoice.recipientRef) {
    page.drawText(`Ref: ${safeAscii(invoice.recipientRef)}`, { x: 42, y: 656, size: 9.5, font: reg, color: rgb(0.35, 0.38, 0.45) });
  }
  page.drawText(`Due Date: ${safeAscii(invoice.dueDate)}`, { x: 410, y: 688, size: 10, font: bold });

  // Table header
  page.drawRectangle({ x: 42, y: 612, width: 511, height: 24, color: rgb(0.94, 0.95, 0.97) });
  page.drawText('DESCRIPTION', { x: 52, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText('QTY', { x: 350, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText('UNIT (LKR)', { x: 400, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });
  page.drawText('AMOUNT (LKR)', { x: 472, y: 620, size: 8.5, font: bold, color: rgb(0.3, 0.34, 0.4) });

  let y = 590;
  for (const item of invoice.lineItems || []) {
    const qty = Number(item.quantity || 0);
    const price = Number(item.unitPriceLkr || 0);
    page.drawText(safeAscii(item.description).slice(0, 48), { x: 52, y, size: 10, font: reg });
    page.drawText(String(qty), { x: 352, y, size: 10, font: reg });
    page.drawText(price.toLocaleString('en-US'), { x: 402, y, size: 10, font: reg });
    page.drawText((qty * price).toLocaleString('en-US'), { x: 474, y, size: 10, font: bold });
    y -= 24;
  }

  y -= 16;
  page.drawLine({ start: { x: 340, y }, end: { x: 553, y }, thickness: 1, color: rgb(0.85, 0.87, 0.9) });
  y -= 20;
  page.drawText('Subtotal:', { x: 375, y, size: 10, font: reg });
  page.drawText(`LKR ${Number(invoice.subtotalLkr || 0).toLocaleString('en-US')}`, { x: 465, y, size: 10, font: reg });
  y -= 18;
  page.drawText('Discount:', { x: 375, y, size: 10, font: reg });
  page.drawText(`- LKR ${Number(invoice.discountLkr || 0).toLocaleString('en-US')}`, { x: 465, y, size: 10, font: reg });
  y -= 24;
  page.drawRectangle({ x: 365, y: y - 8, width: 188, height: 28, color: rgb(0.06, 0.08, 0.14) });
  page.drawText('TOTAL DUE:', { x: 375, y: y + 2, size: 10, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`LKR ${Number(invoice.totalLkr || 0).toLocaleString('en-US')}`, { x: 455, y: y + 2, size: 10.5, font: bold, color: rgb(0.46, 0.98, 0.57) });

  if (invoice.bankDetails) {
    page.drawText('Bank / Settlement Details:', { x: 42, y: 120, size: 9, font: bold });
    page.drawText(safeAscii(invoice.bankDetails).slice(0, 90), { x: 42, y: 104, size: 9, font: reg, color: rgb(0.3, 0.34, 0.4) });
  }
  page.drawText('Generated by Meridian Academy Finance & Payroll Desk', { x: 42, y: 40, size: 8, font: reg, color: rgb(0.5, 0.53, 0.6) });

  return Buffer.from(await doc.save());
}

export async function generateReportCardPdf(user, submissions) {
  const doc = await PDFDocument.create();
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595.28, 841.89]);

  page.drawRectangle({ x: 0, y: 745, width: 595.28, height: 96.89, color: rgb(0.14, 0.38, 0.92) });
  page.drawText('MERIDIAN ACADEMY — MARKS & RANK REPORT', { x: 40, y: 800, size: 15, font: bold, color: rgb(1, 1, 1) });
  page.drawText(`${safeAscii(user.displayName)} | ID: ${safeAscii(user.studentId || 'Pending')} | Batch ${safeAscii(user.batchYear || '2027')}`, {
    x: 40, y: 774, size: 10, font: reg, color: rgb(0.92, 0.95, 1),
  });

  let y = 700;
  page.drawText('Released Paper Results', { x: 40, y, size: 12, font: bold });
  y -= 26;
  page.drawRectangle({ x: 40, y: y - 4, width: 515, height: 22, color: rgb(0.95, 0.96, 0.98) });
  page.drawText('PAPER', { x: 48, y: y + 3, size: 8.5, font: bold });
  page.drawText('MCQ', { x: 270, y: y + 3, size: 8.5, font: bold });
  page.drawText('PART II', { x: 315, y: y + 3, size: 8.5, font: bold });
  page.drawText('TOTAL', { x: 375, y: y + 3, size: 8.5, font: bold });
  page.drawText('Z-SCORE', { x: 425, y: y + 3, size: 8.5, font: bold });
  page.drawText('ISLAND', { x: 485, y: y + 3, size: 8.5, font: bold });
  y -= 24;

  const released = (submissions || []).filter((s) => s.released);
  if (released.length === 0) {
    page.drawText('No released results recorded yet.', { x: 48, y, size: 10, font: reg });
  } else {
    for (const s of released.slice(0, 22)) {
      page.drawText(safeAscii(s.paperTitle || s.paperId).slice(0, 34), { x: 48, y, size: 9.5, font: reg });
      page.drawText(String(s.mcqScore ?? '-'), { x: 272, y, size: 9.5, font: reg });
      page.drawText(String(s.partTwoScore ?? '-'), { x: 320, y, size: 9.5, font: reg });
      page.drawText(`${s.totalScore ?? '-'} (${s.grade || '-'})`, { x: 375, y, size: 9.5, font: bold });
      page.drawText(String(s.zScore ?? '-'), { x: 428, y, size: 9.5, font: reg });
      page.drawText(`#${s.islandRank ?? '-'}`, { x: 488, y, size: 9.5, font: bold });
      y -= 22;
    }
  }
  return Buffer.from(await doc.save());
}
