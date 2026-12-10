import { useState } from 'react';
import { CartButton } from './components/Cart.jsx';
import { NavLink, Route, Routes, Navigate, useNavigate } from 'react-router-dom';
import Composer from './pages/Composer.jsx';
import Home, { FACEBOOK_URL } from './pages/Home.jsx';
import Costs from './pages/Costs.jsx';
import Dictionary from './pages/Dictionary.jsx';
import PlantCare from './pages/PlantCare.jsx';
import Account from './pages/Account.jsx';
import Admin from './pages/Admin.jsx';
import Search from './pages/Search.jsx';
import { ShareCompo, SharePack } from './pages/ShareView.jsx';
import OrderStatus from './pages/OrderStatus.jsx';
import Labels from './pages/Labels.jsx';
import Publications from './pages/Publications.jsx';
import Gifts from './pages/Gifts.jsx';
import Business from './pages/Business.jsx';
import InstallHint from './components/InstallHint.jsx';
import { useAuth } from './auth.jsx';
import { setLang, isAr, t } from './i18n.js';

function SearchBox({ onDone }) {
  const [q, setQ] = useState('');
  const navigate = useNavigate();
  return (
    <form
      className="header-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        navigate(`/recherche?q=${encodeURIComponent(q.trim())}`);
        onDone?.();
      }}
    >
      <input type="search" placeholder={t("Rechercher une plante, un pot…")} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t("Rechercher")} />
    </form>
  );
}

function RequireAdmin({ children }) {
  const { user, ready, isAdmin } = useAuth();
  if (!ready) return <div className="loading">Chargement…</div>;
  if (!user) return <Navigate to="/compte?next=admin" replace />;
  if (!isAdmin) return <div className="notice danger">Cette partie est réservée à l’administrateur.</div>;
  // Les pages d'administration restent en français, de gauche à droite
  return <div dir="ltr" lang="fr" className="admin-zone">{children}</div>;
}

export default function App() {
  const { user, isAdmin } = useAuth();

  const NAV = [
    { to: '/', label: t("Accueil"), icon: '🏠', end: true },
    { to: '/composer', label: t("Composer"), icon: '🪴' },
    { to: '/cadeaux', label: t("Cadeaux"), icon: '🎁' },
    { to: '/dictionnaire', label: isAdmin ? t("Plantes") : t("Dictionnaire"), icon: '📖' },
    ...(isAdmin
      ? [
          { to: '/couts', label: 'Coûts', icon: '📊' },
          { to: '/admin', label: 'Admin', icon: '🛡️' },
        ]
      : []),
    { to: '/compte', label: user ? user.name.split(' ')[0] : t("Connexion"), icon: user ? '👤' : '🔑' },
  ];

  return (
    <div className="app">
      <header className="topbar">
        <NavLink to="/" className="brand">
          <img src="/images/logo.png" alt="" className="brand-logo" />
          <span>
            <strong>FIORA</strong>
            <small>Green Carthage by Elyes</small>
          </span>
        </NavLink>
        <SearchBox />
        <a href={FACEBOOK_URL} target="_blank" rel="noreferrer" className="fb-link" aria-label={t("FIORA sur Facebook")} title={t("FIORA sur Facebook")}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.69 4.53-4.69 1.31 0 2.68.23 2.68.23v2.97h-1.51c-1.49 0-1.96.93-1.96 1.89v2.26h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z"/></svg>
        </a>
        <button type="button" className="lang-toggle" onClick={() => setLang(isAr() ? 'fr' : 'ar')} title={isAr() ? 'Français' : 'العربية'} aria-label={isAr() ? 'Passer en français' : 'التبديل إلى العربية'}>
          {isAr() ? 'FR' : 'ع'}
        </button>
        <CartButton />
        <NavLink to="/recherche" className="mobile-search" aria-label={t('Rechercher')}>🔍</NavLink>
        <nav className="topnav">
          {NAV.filter((n) => !n.mobileOnly).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.to === '/compte' && user?.avatar_url ? <img className="avatar-xs" src={user.avatar_url} alt="" referrerPolicy="no-referrer" /> : n.icon} {n.label}
            </NavLink>
          ))}
        </nav>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/composer" element={<Composer />} />
          <Route path="/cadeaux" element={<Gifts />} />
          <Route path="/entreprises" element={<Business />} />
          <Route path="/dictionnaire" element={<Dictionary />} />
          <Route path="/dictionnaire/:id" element={<PlantCare />} />
          <Route path="/recherche" element={<Search />} />
          <Route path="/compte" element={<Account />} />
          <Route path="/c/:plantId/:potId" element={<ShareCompo />} />
          <Route path="/pack/:id" element={<SharePack />} />
          <Route path="/commande/:id" element={<OrderStatus />} />
          <Route path="/etiquettes" element={<RequireAdmin><Labels /></RequireAdmin>} />
          <Route path="/publications" element={<RequireAdmin><Publications /></RequireAdmin>} />
          <Route path="/couts" element={<RequireAdmin><Costs /></RequireAdmin>} />
          <Route path="/admin" element={<RequireAdmin><Admin /></RequireAdmin>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      <InstallHint />

      {/* Barre de navigation en bas sur mobile */}
      <nav className="bottomnav" style={{ gridTemplateColumns: `repeat(${NAV.length}, 1fr)` }}>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <span className="icon">{n.icon}</span>
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
