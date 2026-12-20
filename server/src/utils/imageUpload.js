import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { AppError } from './appError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const PRIVATE_STORAGE_ROOT = path.resolve(
  __dirname,
  '../../storage/private_photos'
);

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export const ALLOWED_IMAGE_TYPES = Object.freeze({
  'image/jpeg': { ext: 'jpg' },
  'image/png': { ext: 'png' },
  'image/webp': { ext: 'webp' },
});

/**
 * Inspect actual magic bytes so renamed/spoofed files (e.g., .txt or SVG named .png)
 * are strictly rejected even if the client lies about Content-Type.
 */
export function detectImageMimeFromBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

export const photoUploadMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PHOTO_BYTES,
    files: 1,
  },
  fileFilter(req, file, cb) {
    if (!ALLOWED_IMAGE_TYPES[file.mimetype]) {
      return cb(
        new AppError(
          400,
          'Only JPEG, PNG, and WebP images are allowed.',
          'INVALID_IMAGE_TYPE'
        )
      );
    }
    return cb(null, true);
  },
});

export function assertSafeStorageKey(storageKey, rootDir = PRIVATE_STORAGE_ROOT) {
  const resolvedRoot = path.resolve(rootDir);
  const resolvedTarget = path.resolve(resolvedRoot, storageKey);
  if (!resolvedTarget.startsWith(resolvedRoot + path.sep)) {
    throw new AppError(400, 'Invalid storage key', 'INVALID_PATH');
  }
  return resolvedTarget;
}

export async function savePrivatePhoto({
  userId,
  buffer,
  declaredMime,
  rootDir = PRIVATE_STORAGE_ROOT,
}) {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, 'Image file is required', 'MISSING_FILE');
  }
  if (buffer.length > MAX_PHOTO_BYTES) {
    throw new AppError(413, 'Image exceeds maximum size of 5 MB', 'FILE_TOO_LARGE');
  }

  const detectedMime = detectImageMimeFromBytes(buffer);
  if (!detectedMime || !ALLOWED_IMAGE_TYPES[detectedMime]) {
    throw new AppError(
      400,
      'Uploaded file is not a valid JPEG, PNG, or WebP image.',
      'INVALID_IMAGE_SIGNATURE'
    );
  }
  if (declaredMime && declaredMime !== detectedMime) {
    throw new AppError(
      400,
      'Image content does not match the declared file type.',
      'MIME_MISMATCH'
    );
  }

  const safeUserDir = String(userId).replace(/[^a-zA-Z0-9_-]/g, '');
  const ext = ALLOWED_IMAGE_TYPES[detectedMime].ext;
  const filename = `${crypto.randomUUID()}.${ext}`;
  const storageKey = `${safeUserDir}/${filename}`;
  const fullPath = assertSafeStorageKey(storageKey, rootDir);

  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);

  return {
    storageKey,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
  };
}

export async function readPrivatePhoto(storageKey, rootDir = PRIVATE_STORAGE_ROOT) {
  const fullPath = assertSafeStorageKey(storageKey, rootDir);
  try {
    return await fs.readFile(fullPath);
  } catch (err) {
    if (err.code === 'ENOENT') {
      throw new AppError(404, 'Photo file not found', 'FILE_NOT_FOUND');
    }
    throw err;
  }
}

export async function deletePrivatePhoto(storageKey, rootDir = PRIVATE_STORAGE_ROOT) {
  try {
    const fullPath = assertSafeStorageKey(storageKey, rootDir);
    await fs.unlink(fullPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}
