// =====================================================================
// En-tête du site : barre d'annonces + logo / recherche / compte / panier
// + barre des catégories (style boutique en ligne).
// =====================================================================
import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import { CartButton } from './Cart.jsx';
import { useAuth } from '../auth.jsx';
import { setLang, isAr, t } from '../i18n.js';

// Mode sombre : gardé dans le navigateur, appliqué sur <html data-theme="dark">
function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === 'dark');
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
    try { localStorage.setItem('fiora-theme', next ? 'dark' : 'light'); } catch {}
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', next ? '#121814' : '#1f3d2b');
  };
  return [dark, toggle];
}
import { FACEBOOK_URL, INSTAGRAM_URL } from '../pages/Home.jsx';

const ANNOUNCES = [
  '🌿 Plantes préparées à la main à Carthage',
  '💰 Tous nos prix sont en dinars tunisiens (DT)',
  '🪴 Rempotage et décoration inclus',
  '🎁 Emballage cadeau disponible',
  '💬 Conseils gratuits après l’achat',
];

// Liens de la barre des catégories
const SHOP_LINKS = [
  { to: '/boutique', label: 'Toute la boutique', icon: '🛍️' },
  { to: '/boutique?cat=interieur', label: 'Plantes d’intérieur' },
  { to: '/boutique?cat=exterieur', label: 'Balcon / extérieur' },
  { to: '/boutique?cat=succulente', label: 'Plantes grasses' },
  { to: '/boutique?cat=fleurie', label: 'Fleuries' },
  { to: '/boutique?cat=aromatique', label: 'Aromatiques' },
  { to: '/composer', label: 'Composer', icon: '🪴' },
  { to: '/cadeaux', label: 'Cadeaux', icon: '🎁' },
];

function SearchBox() {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  return (
    <form
      className="hdr-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/recherche?q=${encodeURIComponent(q.trim())}`);
      }}
    >
      <input type="search" placeholder={t('Rechercher une plante, un pot…')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('Rechercher')} />
      <button type="submit" aria-label={t('Rechercher')}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      </button>
    </form>
  );
}

const UserIcon = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
);

export default function SiteHeader() {
  const { user, isAdmin } = useAuth();
  const [dark, toggleTheme] = useTheme();
  const loc = useLocation();
  // Sur mobile : l'en-tête se réduit quand on descend dans la page
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const on = () => setCompact(window.scrollY > 80);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // un lien avec ?cat= est actif seulement si la catégorie correspond
  const isOn = (to) => {
    const [path, query = ''] = to.split('?');
    if (loc.pathname !== path) return false;
    const want = new URLSearchParams(query).get('cat');
    const have = new URLSearchParams(loc.search).get('cat');
    return (want || null) === (have || null);
  };

  return (
    <header className={compact ? 'site-header compact' : 'site-header'}>
      <div className="announce" aria-label={t('Informations')}>
        <div className="announce-track">
          {[...ANNOUNCES, ...ANNOUNCES].map((a, i) => (
            <span key={i} aria-hidden={i >= ANNOUNCES.length}>{t(a)}</span>
          ))}
        </div>
      </div>

      <div className="header-main">
        <NavLink to="/" className="brand">
          <img src="/images/logo.png" alt="" className="brand-logo" />
          <span>
            <strong>FIORA</strong>
            <small>Green Carthage</small>
          </span>
        </NavLink>

        <SearchBox />

        <div className="header-actions">
          <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" className="hdr-round fb" aria-label={t('FIORA sur Facebook')} title={t('FIORA sur Facebook')}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.23 2.68.23v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" /></svg>
          </a>
          <a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" className="hdr-round ig" aria-label={t('FIORA sur Instagram')} title={t('FIORA sur Instagram')}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M12 2.16c3.2 0 3.58.01 4.85.07 3.25.15 4.77 1.69 4.92 4.92.06 1.27.07 1.65.07 4.85s-.01 3.58-.07 4.85c-.15 3.23-1.66 4.77-4.92 4.92-1.27.06-1.65.07-4.85.07s-3.58-.01-4.85-.07c-3.26-.15-4.77-1.7-4.92-4.92C2.17 15.58 2.16 15.2 2.16 12s.01-3.58.07-4.85C2.38 3.92 3.9 2.38 7.15 2.23 8.42 2.17 8.8 2.16 12 2.16zM12 0C8.74 0 8.33.01 7.05.07 2.7.27.27 2.69.07 7.05.01 8.33 0 8.74 0 12s.01 3.67.07 4.95c.2 4.36 2.62 6.78 6.98 6.98C8.33 23.99 8.74 24 12 24s3.67-.01 4.95-.07c4.35-.2 6.78-2.62 6.98-6.98.06-1.28.07-1.69.07-4.95s-.01-3.67-.07-4.95c-.2-4.35-2.62-6.78-6.98-6.98C15.67.01 15.26 0 12 0zm0 5.84a6.16 6.16 0 1 0 0 12.32 6.16 6.16 0 0 0 0-12.32zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.85a1.44 1.44 0 1 0 0 2.88 1.44 1.44 0 0 0 0-2.88z" /></svg>
          </a>
          <button type="button" className="hdr-round theme-toggle" onClick={toggleTheme} title={dark ? t('Mode clair') : t('Mode sombre')} aria-label={dark ? t('Passer en mode clair') : t('Passer en mode sombre')}>
            {dark ? (
              <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
            ) : (
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" /></svg>
            )}
          </button>
          <button type="button" className="hdr-round lang" onClick={() => setLang(isAr() ? 'fr' : 'ar')} title={isAr() ? 'Français' : 'العربية'} aria-label={isAr() ? 'Passer en français' : 'التبديل إلى العربية'}>
            {isAr() ? 'FR' : 'AR'}
          </button>
          {isAdmin && (
            <>
              <NavLink to="/couts" className="hdr-icon admin-ico"><span className="hdr-emoji">📊</span><span className="hdr-label">{t('Coûts')}</span></NavLink>
              <NavLink to="/admin" className="hdr-icon admin-ico"><span className="hdr-emoji">🛡️</span><span className="hdr-label">{t('Admin')}</span></NavLink>
            </>
          )}
          <NavLink to="/compte" className="hdr-icon">
            {user?.avatar_url ? <img className="hdr-avatar" src={user.avatar_url} alt="" referrerPolicy="no-referrer" /> : <UserIcon />}
            <span className="hdr-label">{user ? user.name.split(' ')[0] : t('Connexion')}</span>
          </NavLink>
          <CartButton />
        </div>
      </div>

      <div className="hdr-search-mobile"><SearchBox /></div>

      <nav className="header-nav" aria-label={t('Catégories')}>
        <div className="header-nav-inner">
          <NavLink to="/" end className="hnav">{t('Accueil')}</NavLink>
          {SHOP_LINKS.map((l) => (
            <Link key={l.to} to={l.to} className={isOn(l.to) ? 'hnav active' : 'hnav'}>
              {l.icon && <span className="hnav-ico">{l.icon}</span>}{t(l.label)}
            </Link>
          ))}
          <NavLink to="/dictionnaire" className="hnav">📖 {isAdmin ? t('Plantes') : t('Dictionnaire')}</NavLink>
        </div>
      </nav>
    </header>
  );
}
