// =====================================================================
// Comptes : email + mot de passe, connexion Google, sessions, rôles.
// Aucune dépendance externe : scrypt (Node) pour les mots de passe,
// vérification du jeton Google via l'API officielle tokeninfo.
// =====================================================================
import { Router } from 'express';
import crypto from 'node:crypto';
import { upload, saveUpload, UPLOAD_ERROR } from './uploads.js';
import { publicOrder } from './orders.js';
import { asyncRoute } from './util.js';

const SESSION_DAYS = 30;
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored?.startsWith('scrypt:')) return false;
  const [, salt, hash] = stored.split(':');
  const test = crypto.scryptSync(password, salt, 64);
  return crypto.timingSafeEqual(test, Buffer.from(hash, 'hex'));
}

/** Données d'un utilisateur renvoyées au navigateur (jamais le mot de passe). */
export function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id, email: u.email, name: u.name, phone: u.phone, city: u.city, address: u.address,
    avatar_url: u.avatar_url, role: u.role, has_password: !!u.password_hash, has_google: !!u.google_id,
    created_at: u.created_at,
  };
}

const adminEmails = () =>
  (process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean);

/** Rôle à donner : admin si l'email est dans ADMIN_EMAILS, ou si c'est le tout premier compte sans ADMIN_EMAILS. */
function roleFor(db, email, current = 'client') {
  if (adminEmails().includes(email.toLowerCase())) return 'admin';
  if (current === 'admin') return 'admin';
  if (!adminEmails().length && !db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) return 'admin';
  return current;
}

/**
 * Inscription / connexion par mot de passe : l'email n'est pas vérifié, donc il ne suffit pas à devenir admin.
 * Exception : la première installation, tant qu'aucun admin n'existe.
 */
function passwordRole(db, email, current = 'client') {
  return db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get() ? current : roleFor(db, email, current);
}

function createSession(db, userId, req) {
  const token = crypto.randomBytes(32).toString('hex');
  db.prepare(
    `INSERT INTO sessions (token_hash, user_id, user_agent, expires_at) VALUES (?, ?, ?, datetime('now', '+${SESSION_DAYS} days'))`
  ).run(sha256(token), userId, (req.get('user-agent') || '').slice(0, 200));
  db.prepare("UPDATE users SET login_count = login_count + 1, last_login_at = datetime('now') WHERE id = ?").run(userId);
  return token;
}

/** Middleware : ajoute req.user si un jeton valide est envoyé (Authorization: Bearer ...). */
export function loadUser(db) {
  const stmt = db.prepare(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND u.is_blocked = 0`
  );
  return (req, res, next) => {
    const h = req.get('authorization') || '';
    const token = h.startsWith('Bearer ') ? h.slice(7) : '';
    req.user = token ? stmt.get(sha256(token)) || null : null;
    req.token = token;
    next();
  };
}

export const requireUser = (req, res, next) =>
  req.user ? next() : res.status(401).json({ error: 'Connecte-toi pour continuer' });

export const requireAdmin = (req, res, next) => {
  if (!req.user) return res.status(401).json({ error: 'Connecte-toi avec un compte administrateur' });
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Réservé à l’administrateur' });
  next();
};

// Anti-force brute très simple : 10 essais / 15 min par IP (compteurs séparés : connexion, inscription).
const attempts = new Map();
function tooMany(key) {
  const now = Date.now();
  const list = (attempts.get(key) || []).filter((t) => now - t < 15 * 60 * 1000);
  list.push(now);
  attempts.set(key, list);
  return list.length > 10;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function authRoutes(db) {
  const r = Router();

  r.get('/config', (req, res) => res.json({ google_client_id: process.env.GOOGLE_CLIENT_ID || '' }));

  r.get('/me', (req, res) => res.json({ user: publicUser(req.user) }));

  r.post('/register', (req, res) => {
    const { name, email, password, phone, city } = req.body ?? {};
    if (!name?.trim() || !EMAIL_RE.test(email || '')) return res.status(400).json({ error: 'Nom et email valides obligatoires' });
    if (!password || password.length < 8) return res.status(400).json({ error: 'Mot de passe : 8 caractères minimum' });
    if (tooMany(`register:${req.ip}`)) return res.status(429).json({ error: 'Trop d’essais, réessaie dans 15 minutes' });
    const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim());
    if (existing) {
      return res.status(409).json({
        error: existing.password_hash ? 'Un compte existe déjà avec cet email' : 'Ce compte existe déjà avec Google : connecte-toi avec Google (tu pourras ajouter un mot de passe dans ton profil)',
      });
    }
    const role = passwordRole(db, email.trim());
    const id = db
      .prepare('INSERT INTO users (email, name, phone, city, password_hash, role) VALUES (?,?,?,?,?,?)')
      .run(email.trim(), name.trim().slice(0, 100), (phone || '').slice(0, 30), (city || '').slice(0, 100), hashPassword(password), role)
      .lastInsertRowid;
    const token = createSession(db, id, req);
    res.status(201).json({ token, user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id)) });
  });

  r.post('/login', (req, res) => {
    if (tooMany(`login:${req.ip}`)) return res.status(429).json({ error: 'Trop d’essais, réessaie dans 15 minutes' });
    const { email, password } = req.body ?? {};
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get((email || '').trim());
    if (!u || !verifyPassword(password || '', u.password_hash)) {
      return res.status(401).json({ error: u && !u.password_hash ? 'Ce compte utilise la connexion Google' : 'Email ou mot de passe incorrect' });
    }
    if (u.is_blocked) return res.status(403).json({ error: 'Compte bloqué' });
    const role = passwordRole(db, u.email, u.role);
    if (role !== u.role) db.prepare('UPDATE users SET role = ? WHERE id = ?').run(role, u.id);
    const token = createSession(db, u.id, req);
    res.json({ token, user: publicUser({ ...u, role }) });
  });

  /** Connexion Google : le navigateur envoie le jeton (credential) donné par le bouton Google. */
  r.post('/google', asyncRoute(async (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) return res.status(503).json({ error: 'Connexion Google non configurée (GOOGLE_CLIENT_ID)' });
    const credential = req.body?.credential;
    if (!credential) return res.status(400).json({ error: 'Jeton Google manquant' });

    let info;
    try {
      const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      info = await resp.json();
      if (!resp.ok) throw new Error(info.error_description || 'Jeton refusé');
    } catch (e) {
      return res.status(401).json({ error: 'Connexion Google refusée : ' + e.message });
    }
    if (info.aud !== clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(info.iss)) {
      return res.status(401).json({ error: 'Jeton Google invalide' });
    }
    if (String(info.email_verified) !== 'true') return res.status(401).json({ error: 'Email Google non vérifié' });

    let u = db.prepare('SELECT * FROM users WHERE google_id = ?').get(info.sub) || db.prepare('SELECT * FROM users WHERE email = ?').get(info.email);
    if (u?.is_blocked) return res.status(403).json({ error: 'Compte bloqué' });
    if (u) {
      const role = roleFor(db, u.email, u.role);
      if (role === 'admin' && u.role !== 'admin') {
        // Le compte devient admin : son mot de passe a pu être choisi par quelqu'un d'autre avec cet email.
        db.prepare('UPDATE users SET password_hash = NULL WHERE id = ?').run(u.id);
        db.prepare('DELETE FROM sessions WHERE user_id = ?').run(u.id);
      }
      db.prepare('UPDATE users SET google_id = ?, avatar_url = COALESCE(avatar_url, ?), role = ? WHERE id = ?').run(info.sub, info.picture || null, role, u.id);
    } else {
      const role = roleFor(db, info.email);
      const id = db
        .prepare('INSERT INTO users (email, name, google_id, avatar_url, role) VALUES (?,?,?,?,?)')
        .run(info.email, info.name || info.email.split('@')[0], info.sub, info.picture || null, role).lastInsertRowid;
      u = { id };
    }
    const token = createSession(db, u.id, req);
    res.json({ token, user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(u.id)) });
  }));

  r.post('/logout', (req, res) => {
    if (req.token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(req.token));
    res.json({ ok: true });
  });

  r.put('/me', requireUser, (req, res) => {
    const { name, phone, city, address, new_password, current_password } = req.body ?? {};
    if (new_password) {
      if (new_password.length < 8) return res.status(400).json({ error: 'Mot de passe : 8 caractères minimum' });
      if (req.user.password_hash && !verifyPassword(current_password || '', req.user.password_hash)) {
        return res.status(400).json({ error: 'Mot de passe actuel incorrect' });
      }
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(new_password), req.user.id);
    }
    db.prepare('UPDATE users SET name = COALESCE(?, name), phone = ?, city = ?, address = ? WHERE id = ?').run(
      name?.trim() || null, (phone ?? req.user.phone ?? '').slice(0, 30), (city ?? req.user.city ?? '').slice(0, 100), (address ?? req.user.address ?? '').slice(0, 300), req.user.id
    );
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  });

  /** Photo de profil */
  r.post('/avatar', requireUser, upload.single('image'), asyncRoute(async (req, res, next) => {
    if (!req.file) return res.status(400).json({ error: UPLOAD_ERROR });
    let url;
    try { url = await saveUpload(req.file); } catch (e) { return next(e); }
    db.prepare('UPDATE users SET avatar_url = ? WHERE id = ?').run(url, req.user.id);
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  }));

  r.delete('/avatar', requireUser, (req, res) => {
    db.prepare('UPDATE users SET avatar_url = NULL WHERE id = ?').run(req.user.id);
    res.json({ user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)) });
  });

  r.get('/my-orders', requireUser, (req, res) => {
    const rows = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(rows.map(publicOrder));
  });

  return r;
}
