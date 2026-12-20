// =====================================================================
// Traduction français → arabe de la partie client.
// t('Texte en français') renvoie la traduction quand l'arabe est choisi.
// Les pages d'administration restent en français.
// =====================================================================
import AR from './i18n-ar.js';

const KEY = 'fiora-lang';
let lang = (() => {
  try {
    return localStorage.getItem(KEY) === 'ar' ? 'ar' : 'fr';
  } catch {
    return 'fr';
  }
})();
const listeners = new Set();

export const getLang = () => lang;
export const isAr = () => lang === 'ar';

export function applyDir() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
}

export function setLang(l) {
  lang = l === 'ar' ? 'ar' : 'fr';
  try {
    localStorage.setItem(KEY, lang);
  } catch {}
  applyDir();
  listeners.forEach((f) => f(lang));
}

export function onLangChange(f) {
  listeners.add(f);
  return () => listeners.delete(f);
}

// Les textes gardent leurs anciennes clés (avec emoji) ; on affiche sans emoji ni flèche finale.
const DECOR = /\s*(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)[\uFE0F\u{1F3FB}-\u{1F3FF}]*(?:\u200D\p{Extended_Pictographic}\uFE0F?)*|\s*[→←]\s*$/gu;
const clean = (s) => s.replace(DECOR, '').trimStart();

/** Traduit un texte français (avec variables {nom}). */
export function t(s, vars) {
  let out = lang === 'ar' && typeof s === 'string' ? AR[s] ?? s : s;
  if (typeof out === 'string') out = clean(out);
  if (vars && typeof out === 'string') for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{${k}}`, v);
  return out;
}

/** Nom d'une plante dans la langue choisie. */
export const pname = (p) => (lang === 'ar' && p?.arabic_name ? p.arabic_name : p?.name);

/** Transforme les libellés d'un objet de constantes en libellés traduits à la lecture. */
export function localize(obj, fields = ['label', 'long']) {
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'string') {
      Object.defineProperty(obj, k, { get: () => t(v), enumerable: true });
    } else if (v && typeof v === 'object') {
      for (const f of fields) {
        if (typeof v[f] === 'string') {
          const fr = v[f];
          Object.defineProperty(v, f, { get: () => t(fr), enumerable: true });
        }
      }
    }
  }
  return obj;
}
