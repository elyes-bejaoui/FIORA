// Aperçu Facebook / WhatsApp / Messenger des liens partagés (côté serveur).
import { headers } from 'next/headers';
import { getDb } from '../server/src/app.js';
import { shareInfo } from '../server/src/share.js';

export async function shareMetadata(kind, ...ids) {
  const h = await headers();
  const info = shareInfo(getDb(), kind, ...ids);
  if (!info) return {};
  const base = (process.env.PUBLIC_URL || `${h.get('x-forwarded-proto')?.split(',')[0] || 'http'}://${h.get('host')}`).replace(/\/$/, '');
  const { title, description, image } = info;
  const photo = !image ? `${base}/icons/icon-512.png` : /^https?:/.test(image) ? image : base + image;
  return { title, openGraph: { type: 'website', title, description, images: [photo] }, twitter: { card: 'summary_large_image' } };
}
