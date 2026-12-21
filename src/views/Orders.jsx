'use client';
import { useCallback, useEffect, useState } from 'react';
import { Link } from '../router.jsx';
import { api } from '../api.js';
import { OrdersTab } from './Costs.jsx';

/** Page « Commandes » : indépendante des Coûts, c'est la partie la plus utilisée au quotidien. */
export default function Orders() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const load = useCallback(() => {
    api.admin.overview().then(setData).catch((e) => setError(e.message));
  }, []);
  useEffect(load, [load]);

  if (error && !data) return <div className="notice danger">{error}</div>;
  if (!data) return <div className="loading">Chargement des commandes…</div>;

  return (
    <div>
      <section className="hero row">
        <div>
          <h1>📦 Commandes</h1>
          <p>
            {data.stats.new_orders > 0
              ? `${data.stats.new_orders} nouvelle${data.stats.new_orders > 1 ? 's' : ''} commande${data.stats.new_orders > 1 ? 's' : ''} à traiter.`
              : 'Aucune nouvelle commande pour l’instant.'}{' '}
            Change le statut au fur et à mesure : confirmée → en préparation → prête → vendue / remise.
          </p>
        </div>
        <div className="row-btns">
          <Link to="/couts" className="btn">📊 Coûts & caisse</Link>
        </div>
      </section>
      <OrdersTab currency={data.settings.currency} reload={load} data={data} />
    </div>
  );
}
