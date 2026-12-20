import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { UPLOAD_DIR, IS_VERCEL } from './db.js';

// Vercel refuse les requêtes de plus de 4,5 Mo : on limite à 4 Mo en ligne, 6 Mo sur ton PC.
const MAX = IS_VERCEL ? 4 * 1024 * 1024 : 6 * 1024 * 1024;

/** Réception des photos (jpg, png, webp, gif) en mémoire ; saveUpload() les enregistre ensuite. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)),
});

export const UPLOAD_ERROR = `Image manquante (jpg, png, webp, max ${MAX / 1024 / 1024} Mo)`;

/**
 * Enregistre la photo et renvoie son adresse :
 * - en ligne (BLOB_READ_WRITE_TOKEN défini) → Vercel Blob, adresse https://… ;
 * - sur ton PC → dossier server/uploads, adresse /uploads/….
 */
export async function saveUpload(file) {
  const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg';
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${name}`, file.buffer, { access: 'public', contentType: file.mimetype });
    return blob.url;
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}
