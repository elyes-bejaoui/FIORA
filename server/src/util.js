/** Texte propre à partir d'une valeur envoyée par le navigateur (nombre, vide…). */
export const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);

/** Express 4 n'attrape pas les erreurs des routes async : sans ceci, une erreur arrête le serveur. */
export const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);
