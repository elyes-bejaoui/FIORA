// =====================================================================
// Publication directe sur la page Facebook FIORA (Graph API).
// Nécessite dans server/.env :
//   FB_PAGE_ID     = identifiant de la page
//   FB_PAGE_TOKEN  = jeton d'accès de la page (permissions pages_manage_posts, pages_show_list)
// =====================================================================
import { Router } from 'express';
import multer from 'multer';
import { asyncRoute } from '../util.js';

const GRAPH = 'https://graph.facebook.com/v25.0';
const memory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png)$/.test(file.mimetype)),
});

export default function facebookRoutes() {
  const r = Router();

  r.get('/facebook/status', (req, res) => {
    res.json({ configured: !!(process.env.FB_PAGE_ID && process.env.FB_PAGE_TOKEN) });
  });

  r.post('/facebook/publish', memory.single('image'), asyncRoute(async (req, res) => {
    const pageId = process.env.FB_PAGE_ID;
    const token = process.env.FB_PAGE_TOKEN;
    if (!pageId || !token) return res.status(503).json({ error: 'Publication Facebook non configurée (FB_PAGE_ID et FB_PAGE_TOKEN dans server/.env)' });
    if (!req.file) return res.status(400).json({ error: 'Image manquante' });

    const form = new FormData();
    form.append('source', new Blob([req.file.buffer], { type: req.file.mimetype }), 'fiora.png');
    form.append('message', String(req.body?.message || '').slice(0, 5000));
    form.append('published', 'true');
    form.append('access_token', token);

    try {
      const resp = await fetch(`${GRAPH}/${encodeURIComponent(pageId)}/photos`, { method: 'POST', body: form, signal: AbortSignal.timeout(45000) });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || data.error) {
        const msg = data?.error?.message || `Erreur Facebook ${resp.status}`;
        const expired = data?.error?.code === 190;
        return res.status(502).json({ error: expired ? `Le jeton Facebook a expiré ou n’est plus valide : génère-en un nouveau (voir README). (${msg})` : msg });
      }
      const postId = data.post_id || data.id;
      res.json({ ok: true, id: data.id, post_id: data.post_id, url: postId ? `https://www.facebook.com/${postId}` : null });
    } catch (e) {
      res.status(502).json({ error: 'Impossible de joindre Facebook : ' + e.message });
    }
  }));

  return r;
}
