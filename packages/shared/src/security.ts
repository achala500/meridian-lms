import { ROLE_RANK, STAFF_ROLES, type RoleTier, type StaffRoleRecord } from './types.js';

/**
 * Sri Lankan old NIC (9 digits + V/X) or new NIC (12 digits).
 */
export function isValidSriLankanNic(nic: string): boolean {
  const clean = nic.replace(/[\s-]/g, '').toUpperCase();
  return /^([0-9]{9}[VX]|[0-9]{12})$/.test(clean);
}

/**
 * Sri Lankan mobile number (07xxxxxxxx, +947xxxxxxxx, 947xxxxxxxx, or 7xxxxxxxx).
 */
export function isValidSriLankanPhone(phone: string): boolean {
  const clean = phone.replace(/[\s\-()]/g, '');
  return /^(\+?94|0)?7[0-9]{8}$/.test(clean);
}

/**
 * Neutralize CWE-1236 spreadsheet formula injection before exporting CSV/Excel.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const trimmed = raw.replace(/\r?\n/g, ' ');
  const neutralized = /^[=+\-@\t\r]/.test(trimmed) ? `'${trimmed}` : trimmed;
  if (/[",]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildSafeCsv(headers: string[], rows: unknown[][]): string {
  const lines = [headers.map(sanitizeCsvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(sanitizeCsvCell).join(','));
  }
  return lines.join('\n');
}

export interface FileMagicCheck {
  valid: boolean;
  detectedMime?: 'application/pdf' | 'image/png' | 'image/jpeg' | 'image/webp';
  reason?: string;
}

/**
 * Validate binary file headers (magic bytes) to defeat extension/MIME spoofing.
 */
export function validateFileMagicBytes(
  bytes: Uint8Array,
  allowedMimes: string[] = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
): FileMagicCheck {
  if (!bytes || bytes.length < 12) {
    return { valid: false, reason: 'File is empty or too small' };
  }
  let detected: FileMagicCheck['detectedMime'];

  // PDF: %PDF-
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    detected = 'application/pdf';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  else if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    detected = 'image/png';
  }
  // JPEG: FF D8 FF
  else if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    detected = 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  else if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    detected = 'image/webp';
  }

  if (!detected) {
    return { valid: false, reason: 'Unsupported file signature (only PDF, PNG, JPEG, and WebP allowed)' };
  }
  if (!allowedMimes.includes(detected)) {
    return { valid: false, reason: `File type ${detected} is not allowed here` };
  }
  return { valid: true, detectedMime: detected };
}

export function isStaffRole(role?: RoleTier | null): boolean {
  return !!role && STAFF_ROLES.includes(role);
}

export function hasMinRole(userRole: RoleTier | undefined | null, minRole: RoleTier): boolean {
  if (!userRole) return false;
  return ROLE_RANK[userRole] >= ROLE_RANK[minRole];
}

export function canAccessCenter(staff: StaffRoleRecord | null | undefined, centerId: string): boolean {
  if (!staff || !staff.active) return false;
  if (hasMinRole(staff.role, 'ACADEMY_DIRECTOR')) return true;
  if (staff.role === 'PROVINCIAL_COORDINATOR') return true; // checked against province server-side
  return staff.centerIds.includes(centerId);
}

export function canAccessSubject(staff: StaffRoleRecord | null | undefined, subjectId: string): boolean {
  if (!staff || !staff.active) return false;
  if (hasMinRole(staff.role, 'ACADEMY_DIRECTOR')) return true;
  return staff.subjectIds.includes(subjectId);
}
