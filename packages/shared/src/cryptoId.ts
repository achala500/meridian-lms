import type { SignedIdPayload } from './types.js';

export function formatStudentId(batchYear: string, subjectCode: string, sequenceNum: number): string {
  const yy = String(batchYear || '2027').slice(-2);
  const code = (subjectCode || 'GEN').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 3).padEnd(3, 'X');
  const seq = String(Math.max(1, sequenceNum)).padStart(4, '0');
  return `MRD-${yy}-${code}-${seq}`;
}

interface NodeBufferLike {
  from(input: Uint8Array | string, encoding?: string): { toString(encoding: string): string } & Uint8Array;
}

function getNodeBuffer(): NodeBufferLike | undefined {
  return (globalThis as unknown as { Buffer?: NodeBufferLike }).Buffer;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  const buf = getNodeBuffer();
  if (buf) {
    return buf.from(bytes).toString('base64url');
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(input: string): Uint8Array {
  const buf = getNodeBuffer();
  if (buf) {
    return new Uint8Array(buf.from(input, 'base64url'));
  }
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function encodeSignedQrToken(payload: SignedIdPayload, signatureBytes: Uint8Array): string {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
  return `MRD1.${bytesToBase64Url(jsonBytes)}.${bytesToBase64Url(signatureBytes)}`;
}

export function parseSignedQrToken(token: string): {
  rawMessage: Uint8Array;
  payload: SignedIdPayload;
  signature: Uint8Array;
} | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 3 || parts[0] !== 'MRD1') return null;
  try {
    const rawMessage = base64UrlToBytes(parts[1]);
    const signature = base64UrlToBytes(parts[2]);
    const parsed = JSON.parse(new TextDecoder().decode(rawMessage)) as SignedIdPayload;
    if (!parsed.sid || !parsed.uid || !parsed.batch || !parsed.center || typeof parsed.ver !== 'number') {
      return null;
    }
    return { rawMessage, payload: parsed, signature };
  } catch {
    return null;
  }
}

/**
 * Browser WebCrypto Ed25519 verification (offline-capable in modern Chromium/Safari/Firefox).
 * Expects SPKI DER base64url public key synced from server.
 */
export async function verifySignedQrInBrowser(
  token: string,
  spkiBase64Url: string
): Promise<{ valid: boolean; payload?: SignedIdPayload; reason?: string }> {
  const parsed = parseSignedQrToken(token);
  if (!parsed) return { valid: false, reason: 'Invalid token format' };
  try {
    const keyBytes = base64UrlToBytes(spkiBase64Url);
    const cryptoKey = await globalThis.crypto.subtle.importKey(
      'spki',
      keyBytes as unknown as BufferSource,
      { name: 'Ed25519' },
      false,
      ['verify']
    );
    const ok = await globalThis.crypto.subtle.verify(
      { name: 'Ed25519' },
      cryptoKey,
      parsed.signature as unknown as BufferSource,
      parsed.rawMessage as unknown as BufferSource
    );
    return ok
      ? { valid: true, payload: parsed.payload }
      : { valid: false, reason: 'Signature mismatch — possible forged pass' };
  } catch (err) {
    return { valid: false, reason: err instanceof Error ? err.message : 'Verification failed' };
  }
}
