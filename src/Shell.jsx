'use client';
// Cadre commun à toutes les pages : en-tête, contenu, barre du bas sur mobile.
import { useEffect, useState, useSyncExternalStore } from 'react';
import InstallHint from './components/InstallHint.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import Icon from './components/icons.jsx';
import { AuthProvider, useAuth } from './auth.jsx';
import { getLang, onLangChange, applyDir, t } from './i18n.js';
import { NavLink, Navigate } from './router.jsx';

const never = () => () => {};

export default function Shell({ children }) {
  // shortcut: pages dessinées dans le navigateur (langue, panier et compte y sont gardés) ; à revoir si Google doit lire les fiches sans JavaScript.
  const inBrowser = useSyncExternalStore(never, () => true, () => false);
  return inBrowser ? <AuthProvider><Site>{children}</Site></AuthProvider> : null;
}

function Site({ children }) {
  const { user, isAdmin } = useAuth();
  const [lang, setLang] = useState(getLang());

  useEffect(() => {
    applyDir();
    // Installation sur téléphone (PWA) : uniquement en production.
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
    return onLangChange(setLang);
  }, []);

  const NAV = [
    { to: '/', label: t("Accueil"), icon: 'home', end: true },
    { to: '/composer', label: t("Composer"), icon: 'pot' },
    { to: '/boutique', label: t("Boutique"), icon: 'bag' },
    { to: '/dictionnaire', label: isAdmin ? t("Plantes") : t("Dictionnaire"), icon: 'book' },
    ...(isAdmin
      ? [
          { to: '/couts', label: t('Coûts'), icon: 'chart' },
          { to: '/admin', label: t('Admin'), icon: 'shield' },
        ]
      : []),
    { to: '/compte', label: user ? user.name.split(' ')[0] : t("Connexion"), icon: 'user' },
  ];

  // key : quand on change de langue, toute l'interface est redessinée.
  return (
    <div className="app" key={lang}>
      <SiteHeader />

      <main className="content">{children}</main>

      <InstallHint />

      {/* Barre de navigation en bas sur mobile */}
      <nav className="bottomnav" style={{ gridTemplateColumns: `repeat(${NAV.length}, 1fr)` }}>
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

/** Pages de l'administrateur (l'API vérifie de son côté : ceci n'est que l'affichage). */
export function RequireAdmin({ children }) {
  const { user, ready, isAdmin } = useAuth();
  if (!ready) return <div className="loading">Chargement…</div>;
  if (!user) return <Navigate to="/compte?next=admin" />;
  if (!isAdmin) return <div className="notice danger">Cette partie est réservée à l’administrateur.</div>;
  // Les pages d'administration restent en français, de gauche à droite
  return <div dir="ltr" lang="fr" className="admin-zone">{children}</div>;
}
