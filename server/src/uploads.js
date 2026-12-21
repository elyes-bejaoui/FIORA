import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { UPLOAD_DIR, IS_VERCEL } from './db.js';
import { readBody } from './http.js';

// Vercel refuse les requêtes de plus de 4,5 Mo : on limite à 4 Mo en ligne, 6 Mo sur ton PC.
const MAX = IS_VERCEL ? 4 * 1024 * 1024 : 6 * 1024 * 1024;

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };

/** Étape de route : lit la photo (champ « image ») dans req.file ; saveUpload() l'enregistre ensuite. */
export const receiveImage = (max = MAX, types = Object.keys(EXT)) => async (req, res, next) => {
  const type = req.get('content-type') || '';
  if (!/^multipart\/form-data\b/i.test(type)) return next();
  const raw = await readBody(req.request, max + 64 * 1024); // la photo + les autres champs du formulaire
  let form;
  try { form = raw && (await new Response(raw, { headers: { 'Content-Type': type } }).formData()); } catch {}
  if (!form) return next();
  req.body = Object.fromEntries([...form].filter(([, v]) => typeof v === 'string'));
  const image = form.get('image');
  if (image instanceof Blob && types.includes(image.type) && image.size <= max) {
    req.file = { mimetype: image.type, buffer: Buffer.from(await image.arrayBuffer()) };
  }
  next();
};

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

const TYPES = { ...Object.fromEntries(Object.entries(EXT).map(([type, ext]) => [ext, type])), '.jpeg': 'image/jpeg' };

/** Envoie une photo de server/uploads. Uniquement des images : un fichier d'un autre type n'est jamais servi. */
export function serveUpload(name) {
  const type = /^[\w-][\w.-]*$/.test(name) && TYPES[path.extname(name).toLowerCase()];
  try {
    if (type) return new Response(fs.readFileSync(path.join(UPLOAD_DIR, name)), {
      headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=604800', 'X-Content-Type-Options': 'nosniff' },
    });
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
  return new Response(null, { status: 404 });
}
