// Illustrations des occasions (page Cadeaux). Deux tons par occasion :
// --oc (couleur douce) et --oc-ink (trait), posés ici et réutilisés par la carte.
const ART = {
  anniversaire: ['#f4a6a0', '#9c3b3b', <><path className="f" d="M9 27h30v13H9z" /><path className="w" d="M9 27h30v4c-3 4-5 4-7.500 0-2.500 4-5 4-7.500 0-2.500 4-5 4-7.500 0-2.500 4-4.500 4-7.500 0z" /><path d="M6 40h36M16 27v-7M24 27v-7M32 27v-7M16 15v1M24 15v1M32 15v1" /></>],
  'saint-valentin': ['#f08aa4', '#a3204a', <><path className="f" d="M20 38C9 30 6 24 8 18c2-6 9-6 12-1 3-5 10-5 12 1 2 6-1 12-12 20Z" /><path className="w" d="M35 24c-5-4-7-7-6-10 1-3 5-3 6 0 1-3 5-3 6 0 1 3-1 6-6 10Z" /></>],
  'nouvel-an': ['#b9a5ea', '#54389b', <><circle className="f" cx="20" cy="22" r="4" /><path d="M20 12V7M20 37v-5M10 22H5M35 22h-5M13 15l-4-4M27 15l4-4M13 29l-4 4M27 29l4 4" /><path className="f" d="m37 31 1.500 4 4 1.500-4 1.500L37 42l-1.500-4-4-1.500 4-1.500z" /><path d="M40 10v4M38 12h4" /></>],
  'fete-des-meres': ['#f3a3c4', '#97305f', <><path d="M24 30V20M18 31l-5-11M30 31l5-11" /><path className="f" d="M19 9c2 2 3 1 5-2 2 3 3 4 5 2 1 6 0 11-5 11s-6-5-5-11ZM7 13c2 1 3 0 4-3 2 2 4 3 6 1 1 5 0 9-4 10s-6-3-6-8ZM41 13c-2 1-3 0-4-3-2 2-4 3-6 1-1 5 0 9 4 10s6-3 6-8Z" /><path className="w" d="M13 27h22l-7 15h-8z" /><path d="M17 35h14" /></>],
  maison: ['#8fcbb0', '#1f6149', <><path className="f" d="M10 22v19h28V22L24 10z" /><path d="M5 25 24 8l19 17" /><path className="w" d="M20 41V31h8v10z" /><path d="M24 24c-3-2-4-3-3-5 1-1 2-1 3 0 1-1 2-1 3 0 1 2 0 3-3 5Z" /></>],
  mariage: ['#e8c77a', '#7d5a12', <><circle cx="18" cy="29" r="11" /><circle cx="31" cy="29" r="11" /><path className="f" d="m13 9 2-4h6l2 4-5 7z" /><path d="M13 9h10" /></>],
  naissance: ['#9ccbee', '#245b8c', <><path className="f" d="M8 22h31c0 9-6 13-14 13h-3c-8 0-14-5-14-13Z" /><path className="w" d="M23 22V8c-9 0-15 6-15 14z" /><path d="M39 22l2-7h4" /><circle cx="16" cy="40" r="3" /><circle cx="31" cy="40" r="3" /></>],
  reussite: ['#a8c0f2', '#2a4aa0', <><path className="f" d="M3 19 24 9l21 10-21 10z" /><path className="w" d="M12 24v10c5 5 19 5 24 0V24l-12 5z" /><path d="M41 21v12" /><circle className="f" cx="41" cy="36" r="2.500" /></>],
  merci: ['#f6b68f', '#97461c', <><path className="w" d="M6 14h36v25H6z" /><path className="f" d="m6 14 18 14 18-14z" /><path d="m6 39 13-15M42 39 29 24" /></>],
  retablissement: ['#f7d36b', '#80600a', <><circle className="f" cx="20" cy="19" r="8" /><path d="M20 6V3M8 19H5M11 10 9 8M29 10l2-2M11 28l-2 2" /><path className="w" d="M17 40c-9 0-9-11 0-11 1-8 14-9 16-1 11-1 11 12 1 12z" /></>],
  bureau: ['#b5c4a0', '#4c6230', <><path d="M18 15v-5h12v5" /><path className="f" d="M6 15h36v25H6z" /><path className="w" d="M6 15h36v9c-11 5-25 5-36 0z" /><path d="M24 25v5" /></>],
  aid: ['#86c9c8', '#17605f', <><path className="f" d="M25 7a17 17 0 1 0 15 25A15 15 0 0 1 25 7Z" /><path className="w" d="m36 10 2 4.500 4.500.5-3.500 3 1 4.500-4-2.500-4 2.500 1-4.500-3.500-3 4.500-.5z" /></>],
};

/** Couleurs d'une occasion, à poser en style sur la carte ou la section. */
export const occasionColors = (key) => ({ '--oc': ART[key]?.[0] || '#a8c0f2', '--oc-ink': ART[key]?.[1] || '#2a4aa0' });

export default function OccasionArt({ name, size = 64 }) {
  return <svg className="oc-art" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true">{ART[name]?.[2]}</svg>;
}
