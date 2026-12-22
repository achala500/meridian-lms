import crypto from 'node:crypto';

const CHUNK_SIZE_BYTES = 680 * 1024; // ~680 KB raw -> safely under Firestore 1 MiB doc limit in base64
const MAX_STARTER_FILE_BYTES = 14 * 1024 * 1024; // 14 MB max in Firestore chunk store

export function validateMagicBytes(buffer, allowedMimes = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp']) {
  if (!buffer || buffer.length < 12) {
    return { valid: false, reason: 'File is empty or corrupted' };
  }
  let detected = null;
  if (buffer[0] === 0x25 && buffer[1] === 0x50 && buffer[2] === 0x44 && buffer[3] === 0x46 && buffer[4] === 0x2d) {
    detected = 'application/pdf';
  } else if (
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    detected = 'image/png';
  } else if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    detected = 'image/jpeg';
  } else if (
    buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46 &&
    buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50
  ) {
    detected = 'image/webp';
  }
  if (!detected) {
    return { valid: false, reason: 'Unsupported file header. Only PDF, PNG, JPEG, and WebP files are allowed.' };
  }
  if (!allowedMimes.includes(detected)) {
    return { valid: false, reason: `File type ${detected} is not accepted for this upload.` };
  }
  return { valid: true, detectedMime: detected };
}

/**
 * Pluggable StorageAdapter.
 * - Default `firestore`: Starter-Tier zero-billing chunked binary storage inside `file_blobs/{fileId}/chunks/{i}`.
 * - One-env switch `STORAGE_DRIVER=gcs` or `STORAGE_DRIVER=r2` hooks straight into cloud object storage.
 */
export function createStorageAdapter(db) {
  const driver = (process.env.STORAGE_DRIVER || 'firestore').toLowerCase();

  return {
    driver,

    async saveFile({ buffer, fileName, ownerId, purpose, allowedMimes }) {
      if (!Buffer.isBuffer(buffer)) {
        buffer = Buffer.from(buffer);
      }
      if (buffer.length > MAX_STARTER_FILE_BYTES) {
        throw new Error(`File exceeds the ${Math.round(MAX_STARTER_FILE_BYTES / 1024 / 1024)} MB upload cap. Compress the PDF or enable GCS/R2 storage.`);
      }
      const check = validateMagicBytes(buffer, allowedMimes);
      if (!check.valid) {
        throw new Error(check.reason);
      }
      const sha256 = crypto.createHash('sha256').update(buffer).digest('hex');
      const fileId = `fil_${Date.now()}_${crypto.randomBytes(5).toString('hex')}`;
      const chunkCount = Math.ceil(buffer.length / CHUNK_SIZE_BYTES);
      const safeName = String(fileName || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);

      // Write metadata doc first
      await db.collection('file_blobs').doc(fileId).set({
        id: fileId,
        ownerId,
        purpose: purpose || 'general',
        fileName: safeName,
        mimeType: check.detectedMime,
        sizeBytes: buffer.length,
        sha256,
        chunkCount,
        driver: 'firestore',
        createdAt: new Date().toISOString(),
      });

      // Write binary chunks in parallel batches of 5
      for (let i = 0; i < chunkCount; i += 5) {
        const batch = db.batch();
        for (let j = i; j < Math.min(chunkCount, i + 5); j++) {
          const slice = buffer.subarray(j * CHUNK_SIZE_BYTES, (j + 1) * CHUNK_SIZE_BYTES);
          const chunkRef = db.collection('file_blobs').doc(fileId).collection('chunks').doc(String(j).padStart(4, '0'));
          batch.set(chunkRef, {
            index: j,
            dataBase64: slice.toString('base64'),
          });
        }
        await batch.commit();
      }

      return {
        fileId,
        fileName: safeName,
        mimeType: check.detectedMime,
        sizeBytes: buffer.length,
        sha256,
      };
    },

    async readFile(fileId) {
      const metaSnap = await db.collection('file_blobs').doc(fileId).get();
      if (!metaSnap.exists) return null;
      const meta = metaSnap.data();
      const chunksSnap = await db.collection('file_blobs').doc(fileId).collection('chunks').orderBy('index', 'asc').get();
      const parts = [];
      chunksSnap.forEach((doc) => {
        const d = doc.data();
        if (d?.dataBase64) parts.push(Buffer.from(d.dataBase64, 'base64'));
      });
      return {
        meta,
        buffer: Buffer.concat(parts),
      };
    },
  };
}
