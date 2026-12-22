import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  formatStudentId,
  encodeSignedQrToken,
  parseSignedQrToken,
  verifySignedQrInBrowser,
  buildSafeCsv,
  sanitizeCsvCell,
  isValidSriLankanNic,
  isValidSriLankanPhone,
  validateFileMagicBytes,
  computePaperReleaseStandings,
  calculateMarkerPayoutTotal,
  hasMinRole,
} from '../../packages/shared/dist/index.js';

test('formatStudentId formats structured Meridian IDs', () => {
  assert.equal(formatStudentId('2027', 'phy', 1), 'MRD-27-PHY-0001');
  assert.equal(formatStudentId('2026', 'cm', 42), 'MRD-26-CMX-0042');
});

test('Ed25519 signed QR token passes valid verification and rejects tampered payloads', async () => {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
  const spkiB64Url = publicKey.export({ type: 'spki', format: 'der' }).toString('base64url');
  const payload = { sid: 'MRD-27-PHY-0001', uid: 'uid_abc', batch: '2027', center: 'c001', ver: 1 };
  const raw = Buffer.from(JSON.stringify(payload), 'utf8');
  const sig = crypto.sign(null, raw, privateKey);
  const token = encodeSignedQrToken(payload, new Uint8Array(sig));

  const parsed = parseSignedQrToken(token);
  assert.ok(parsed);
  assert.equal(parsed.payload.sid, 'MRD-27-PHY-0001');

  const ok = await verifySignedQrInBrowser(token, spkiB64Url);
  assert.equal(ok.valid, true);

  // Tamper with payload bytes while keeping old signature
  const tamperedPayload = Buffer.from(JSON.stringify({ ...payload, sid: 'MRD-27-PHY-9999' })).toString('base64url');
  const parts = token.split('.');
  const forged = `${parts[0]}.${tamperedPayload}.${parts[2]}`;
  const rejected = await verifySignedQrInBrowser(forged, spkiB64Url);
  assert.equal(rejected.valid, false);
});

test('CWE-1236 CSV neutralization prefixes formula triggers', () => {
  assert.equal(sanitizeCsvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizeCsvCell('+cmd|"/C calc"!A0'), '"\'+cmd|""/C calc""!A0"');
  assert.equal(sanitizeCsvCell('@malicious'), "'@malicious");
  const csv = buildSafeCsv(['Name', 'Note'], [['=EVIL', 'Normal']]);
  assert.ok(csv.includes("'=EVIL"));
});

test('Sri Lankan NIC and phone regex validation', () => {
  assert.equal(isValidSriLankanNic('200612345678'), true);
  assert.equal(isValidSriLankanNic('991234567V'), true);
  assert.equal(isValidSriLankanNic('12345'), false);
  assert.equal(isValidSriLankanPhone('+94771234567'), true);
  assert.equal(isValidSriLankanPhone('0771234567'), true);
  assert.equal(isValidSriLankanPhone('123'), false);
});

test('magic byte detection rejects spoofed file content', () => {
  const pdfBuf = new Uint8Array(Buffer.from('%PDF-1.7\n1 0 obj\n%%EOF', 'utf8'));
  const pdfCheck = validateFileMagicBytes(pdfBuf);
  assert.equal(pdfCheck.valid, true);
  assert.equal(pdfCheck.detectedMime, 'application/pdf');

  const pngBuf = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52]);
  const pngCheck = validateFileMagicBytes(pngBuf);
  assert.equal(pngCheck.valid, true);
  assert.equal(pngCheck.detectedMime, 'image/png');

  const fakeBuf = new Uint8Array(Buffer.from('<script>alert(1)</script>', 'utf8'));
  const fakeCheck = validateFileMagicBytes(fakeBuf);
  assert.equal(fakeCheck.valid, false);
});

test('computePaperReleaseStandings computes Z-scores, tie ranks, and reward points', () => {
  const subs = [
    { id: 's1', mcqScore: 45, partTwoScore: 45, districtId: 'colombo', centerId: 'c001', batchYear: '2027' },
    { id: 's2', mcqScore: 40, partTwoScore: 40, districtId: 'colombo', centerId: 'c001', batchYear: '2027' },
    { id: 's3', mcqScore: 40, partTwoScore: 40, districtId: 'kandy', centerId: 'c002', batchYear: '2027' },
    { id: 's4', mcqScore: 20, partTwoScore: 20, districtId: 'galle', centerId: 'c003', batchYear: '2027' },
  ];
  const ranked = computePaperReleaseStandings(subs, 100);
  const byId = Object.fromEntries(ranked.map((r) => [r.id, r]));
  assert.equal(byId.s1.islandRank, 1);
  assert.equal(byId.s2.islandRank, 2);
  assert.equal(byId.s3.islandRank, 2);
  assert.equal(byId.s4.islandRank, 4);
  assert.ok(byId.s1.zScore > 0);
  assert.ok(byId.s4.zScore < 0);
  assert.ok(byId.s1.rewardEarned > byId.s4.rewardEarned);
});

test('calculateMarkerPayoutTotal splits pending QA, approved, and paid totals', () => {
  const totals = calculateMarkerPayoutTotal([
    { rateLkr: 150, status: 'PENDING_QA' },
    { rateLkr: 200, status: 'APPROVED' },
    { rateLkr: 300, status: 'PAID' },
  ]);
  assert.equal(totals.pendingQaLkr, 150);
  assert.equal(totals.approvedLkr, 200);
  assert.equal(totals.paidLkr, 300);
});

test('RBAC rank helper enforces strict ordering', () => {
  assert.equal(hasMinRole('SUPER_ADMIN', 'ACADEMY_DIRECTOR'), true);
  assert.equal(hasMinRole('HALL_INVIGILATOR', 'CENTER_HEAD'), false);
  assert.equal(hasMinRole('MARKING_PANELIST', 'MARKING_PANELIST'), true);
});

test('pdf-lib generates valid invoice PDF and NIC-watermarked PDF bytes', async () => {
  const tmpFile = path.resolve('apps/meridian-ops/.tmp-pdfEngine-test.mjs');
  fs.copyFileSync(path.resolve('packages/server-core/pdfEngine.mjs'), tmpFile);
  try {
    const { generateInvoicePdf, stampNicWatermark } = await import(pathToFileURL(tmpFile).href);
    const invPdf = await generateInvoicePdf({
      invoiceNumber: 'INV-2026-0001',
      recipientName: 'Test Student',
      recipientEmail: 'test@example.com',
      lineItems: [{ description: 'Model Paper Pack', quantity: 1, unitPriceLkr: 2500 }],
      subtotalLkr: 2500,
      discountLkr: 0,
      totalLkr: 2500,
      dueDate: '2026-12-31',
      status: 'SENT',
    });
    assert.ok(invPdf.length > 500);
    assert.equal(Buffer.from(invPdf.slice(0, 4)).toString('utf8'), '%PDF');

    const watermarked = await stampNicWatermark(invPdf, {
      nic: '200612345678',
      studentId: 'MRD-27-PHY-0001',
      paperTitle: 'Test Physics Paper',
    });
    assert.ok(watermarked.bytes.length >= invPdf.length);
    assert.equal(Buffer.from(watermarked.bytes.slice(0, 4)).toString('utf8'), '%PDF');
  } finally {
    fs.rmSync(tmpFile, { force: true });
  }
});

test('static hygiene: zero emojis, zero Wikipedia images, zero hardcoded passkeys', () => {
  const emojiRe = /\p{Extended_Pictographic}/u;
  const roots = ['apps/meridian-app/src', 'apps/meridian-ops/src', 'packages/shared/src'];
  const walk = (dir) => {
    const out = [];
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) out.push(...walk(p));
      else if (/\.(ts|tsx|js|jsx|css|html)$/.test(ent.name)) out.push(p);
    }
    return out;
  };
  for (const r of roots) {
    for (const file of walk(r)) {
      const txt = fs.readFileSync(file, 'utf8');
      assert.ok(!emojiRe.test(txt), `Forbidden emoji in ${file}`);
      assert.ok(!/wikipedia\.org|wikimedia\.org/i.test(txt), `Forbidden wiki URL in ${file}`);
      assert.ok(!/Alwis@456|MASTER_PASSKEY|hardcodedPassword/i.test(txt), `Forbidden secret in ${file}`);
    }
  }
});
