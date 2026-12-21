/** Texte propre à partir d'une valeur envoyée par le navigateur (nombre, vide…). */
export const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);

/** Route async : une erreur donne la réponse « Erreur serveur ». */
export const asyncRoute = (fn) => (req, res, next) => fn(req, res, next).catch(next);
