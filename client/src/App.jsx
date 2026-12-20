import { NavLink, Route, Routes, Navigate } from 'react-router-dom';
import Composer from './pages/Composer.jsx';
import Home from './pages/Home.jsx';
import Costs from './pages/Costs.jsx';
import Dictionary from './pages/Dictionary.jsx';
import PlantCare from './pages/PlantCare.jsx';
import Account from './pages/Account.jsx';
import Admin from './pages/Admin.jsx';
import Search from './pages/Search.jsx';
import { SharePack } from './pages/ShareView.jsx';
import { ShareCompo } from './pages/Product.jsx';
import OrderStatus from './pages/OrderStatus.jsx';
import Labels from './pages/Labels.jsx';
import Publications from './pages/Publications.jsx';
import Gifts from './pages/Gifts.jsx';
import Business from './pages/Business.jsx';
import InstallHint from './components/InstallHint.jsx';
import SiteHeader from './components/SiteHeader.jsx';
import Shop from './pages/Shop.jsx';
import { useAuth } from './auth.jsx';
import Icon from './components/icons.jsx';
import { t } from './i18n.js';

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

  return (
    <div className="app">
      <SiteHeader />

      <main className="content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/boutique" element={<Shop />} />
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
            <Icon name={n.icon} />
            <span>{n.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
