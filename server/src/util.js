/** Texte propre à partir d'une valeur envoyée par le navigateur (nombre, vide…). */
export const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);

/** Jour à Tunis (AAAA-MM-JJ), dans `days` jours. */
export const tunisDay = (days = 0) => new Date(Date.now() + days * 864e5).toLocaleDateString('en-CA', { timeZone: 'Africa/Tunis' });

/** Route async : une erreur donne la réponse « Erreur serveur ». */
export const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);
