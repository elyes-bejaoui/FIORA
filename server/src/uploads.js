import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { UPLOAD_DIR, IS_VERCEL } from './db.js';

// Vercel refuse les requêtes de plus de 4,5 Mo : on limite à 4 Mo en ligne, 6 Mo sur ton PC.
const MAX = IS_VERCEL ? 4 * 1024 * 1024 : 6 * 1024 * 1024;

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

/** Réception des photos (jpg, png, webp, gif) en mémoire ; saveUpload() les enregistre ensuite. */
export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX },
  fileFilter: (req, file, cb) => cb(null, Object.hasOwn(EXT, file.mimetype)),
});

export const UPLOAD_ERROR = `Image manquante (jpg, png, webp, max ${MAX / 1024 / 1024} Mo)`;

/** Adresse d'une photo envoyée par saveUpload (sur ton PC ou sur Vercel Blob). */
export const isUploadUrl = (url) => /^(https:\/\/[\w-]+\.public\.blob\.vercel-storage\.com)?\/uploads\/[\w.-]+$/.test(url);

/**
 * Enregistre la photo et renvoie son adresse :
 * - en ligne (BLOB_READ_WRITE_TOKEN défini) → Vercel Blob, adresse https://… ;
 * - sur ton PC → dossier server/uploads, adresse /uploads/….
 */
export async function saveUpload(file) {
  // Extension d'après le type accepté, jamais d'après le nom envoyé (un « .html » serait servi comme une page).
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${EXT[file.mimetype]}`;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import('@vercel/blob');
    const blob = await put(`uploads/${name}`, file.buffer, { access: 'public', contentType: file.mimetype });
    return blob.url;
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, name), file.buffer);
  return `/uploads/${name}`;
}
