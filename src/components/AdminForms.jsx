import { useState } from 'react';
import { api } from '../api.js';
import Modal from './Modal.jsx';
import PotPreview from './PotPreview.jsx';
import { PLACEMENTS } from './PlacementScene.jsx';
import { POT_SHAPES, POT_PATTERNS } from './potShapes.js';
import { CATEGORIES, SUCC_TYPES, GAMMES, SIZES, DIFFICULTY, TOXICITY, POT_CATEGORIES, WATER_NEED, MONTHS, money } from '../utils.js';

export function PhotoInput({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  return (
    <div className="photo-input">
      {value && <img src={value} alt="" />}
      <label className="btn ghost">
        {busy ? 'Envoi…' : value ? 'Changer la photo' : '📷 Ajouter une photo'}
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            setErr('');
            try {
              const { url } = await api.admin.upload(f);
              onChange(url);
            } catch (ex) {
              setErr(ex.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {value && <button type="button" className="btn ghost" onClick={() => onChange(null)}>Retirer</button>}
      {err && <span className="small neg">{err}</span>}
    </div>
  );
}

const CARE_FIELDS = [
  ['light', '☀️ Lumière'],
  ['water_summer', '💧 Arrosage en été'],
  ['water_winter', '🌧️ Arrosage en hiver'],
  ['temperature', '🌡️ Température'],
  ['humidity', '💨 Humidité'],
  ['soil', '🪨 Terre / substrat'],
  ['fertilizer', '🧪 Engrais'],
  ['repotting', '🪴 Rempotage'],
  ['propagation', '✂️ Multiplication'],
  ['toxicity', '⚠️ Toxicité (détail)'],
  ['problems', '🐛 Problèmes fréquents (séparer par « · »)'],
  ['tunis_tips', '🇹🇳 Conseil climat de Tunis'],
];

export function PlantForm({ plant, onClose, onSaved }) {
  const [p, setP] = useState({
    emoji: '🌿', category: 'interieur', size: 'moyen', gamme: 'normal', purchase_price: 0, stock_qty: 0,
    in_shop: 1, difficulty: 1, toxicity_level: 'faible', ...plant,
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.admin.savePlant(p);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={plant.id ? `Modifier : ${plant.name}` : 'Nouvelle plante'} onClose={onClose} wide>
      <form className="form" onSubmit={save}>
        <h3>Infos & stock</h3>
        <div className="form-grid">
          <label>Nom *<input required value={p.name || ''} onChange={set('name')} /></label>
          <label>Nom en arabe<input dir="rtl" value={p.arabic_name || ''} onChange={set('arabic_name')} /></label>
          <label>Nom latin<input value={p.latin_name || ''} onChange={set('latin_name')} /></label>
          <label>Emoji<input value={p.emoji || ''} onChange={set('emoji')} maxLength={4} /></label>
          <label>Catégorie<select value={p.category} onChange={set('category')}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          {p.category === 'succulente' && (
            <label>Famille (plante grasse)<select value={p.succ_type || ''} onChange={set('succ_type')}><option value="">—</option>{Object.entries(SUCC_TYPES).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}</select></label>
          )}
          <label>Taille<select value={p.size} onChange={set('size')}>{Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Gamme<select value={p.gamme} onChange={set('gamme')}>{Object.entries(GAMMES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label>Prix d’achat (DT)<input type="number" required step="0.1" min="0" value={p.purchase_price} onChange={set('purchase_price')} /></label>
          <label>Quantité en stock<input type="number" required min="0" value={p.stock_qty} onChange={set('stock_qty')} /></label>
          <label>Difficulté<select value={p.difficulty} onChange={set('difficulty')}>{Object.entries(DIFFICULTY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Besoin en eau<select value={p.water_need || 'moyen'} onChange={set('water_need')}>{Object.entries(WATER_NEED).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label>Toxicité<select value={p.toxicity_level} onChange={set('toxicity_level')}>{Object.entries(TOXICITY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></label>
          <label className="toggle"><input type="checkbox" checked={!!p.in_shop} onChange={set('in_shop')} /> Proposée dans le composeur client</label>
        </div>
        <div>
          <strong className="small">📅 Mois de saison (mise en avant automatique « De saison »)</strong>
          <div className="months pick">
            {MONTHS.map((m, i) => {
              const cur = (p.season_months || '').split(',').filter(Boolean).map(Number);
              const on = cur.includes(i + 1);
              return (
                <button
                  type="button"
                  key={m}
                  className={`month ${on ? 'on' : ''}`}
                  onClick={() => {
                    const next = on ? cur.filter((x) => x !== i + 1) : [...cur, i + 1].sort((a, b) => a - b);
                    setP({ ...p, season_months: next.join(',') });
                  }}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <strong className="small">🎨 Variété (couleur des fleurs, type, port) — les variétés d’une même plante s’affichent en pastilles</strong>
          <div className="form-grid two">
            <label>Groupe (même nom = variétés au choix)<input value={p.model || ''} onChange={set('model')} placeholder="ex. Euphorbia milii" /></label>
            <label>Nom de la variété<input value={p.variant_name || ''} onChange={set('variant_name')} placeholder="ex. Rouge" /></label>
            <label>Couleur de la pastille<input type="color" value={p.swatch || '#5a9a40'} onChange={set('swatch')} /></label>
            <label>Couleur des fleurs (3D)<input type="color" value={p.flower_color || '#ffffff'} onChange={set('flower_color')} /></label>
            <label>Port<select value={p.habit || ''} onChange={set('habit')}>
              <option value="">Normal</option><option value="retombant">↓ Retombant</option><option value="grimpant">↑ Grimpant (arceau / tuteur)</option>
            </select></label>
            <label>Cycle de vie<select value={p.cycle || ''} onChange={set('cycle')}>
              <option value="">Vivace (vit plusieurs années)</option><option value="annuelle">🌼 Annuelle (une seule saison)</option>
            </select></label>
          </div>
        </div>
        <div>
          <strong className="small">📍 Où la placer chez le client (dessin « Où placer » dans le composeur)</strong>
          <div className="form-grid two">
            <label>Endroit idéal<select value={p.placement || ''} onChange={set('placement')}>
              <option value="">Automatique (d’après la lumière)</option>
              {Object.entries(PLACEMENTS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.short}</option>)}
            </select></label>
            <label>Possible aussi<select value={p.placement_alt || ''} onChange={set('placement_alt')}>
              <option value="">—</option>
              {Object.entries(PLACEMENTS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.short}</option>)}
            </select></label>
            <label>Hauteur à l’achat (cm, sans pot)<input type="number" min="0" value={p.height_buy ?? ''} onChange={set('height_buy')} /></label>
            <label>Hauteur adulte en pot (cm)<input type="number" min="0" value={p.height_adult ?? ''} onChange={set('height_adult')} /></label>
            <label>Largeur adulte (cm)<input type="number" min="0" value={p.width_adult ?? ''} onChange={set('width_adult')} /></label>
          </div>
          <label>Conseil d’emplacement<textarea rows={2} value={p.placement_note || ''} onChange={set('placement_note')} placeholder="ex. À moins d’1 m d’une fenêtre est, loin de la clim" /></label>
        </div>
        <label>Description (visible par les clients)<textarea rows={2} value={p.description || ''} onChange={set('description')} /></label>
        <label>Note saison / interne<input value={p.season_note || ''} onChange={set('season_note')} /></label>
        <div>
          <strong className="small">📷 Ta photo réelle de la plante</strong>
          <PhotoInput value={p.image_url} onChange={(url) => setP({ ...p, image_url: url })} />
          {!p.image_url && p.wiki_image && <p className="muted small">Sans ta photo, l’app affiche la photo Wikipédia : <img src={p.wiki_image} alt="" className="mini-photo" /></p>}
        </div>
        <label>Article Wikipédia (anglais) pour la photo automatique<input value={p.wiki_title || ''} onChange={set('wiki_title')} placeholder="ex. Jasminum sambac" /></label>

        <h3>Fiche d’entretien (dictionnaire)</h3>
        <div className="form-grid two">
          {CARE_FIELDS.map(([k, label]) => (
            <label key={k}>{label}<textarea rows={2} value={p[k] || ''} onChange={set(k)} /></label>
          ))}
        </div>
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns end">
          {plant.id && (
            <button
              type="button"
              className="btn"
              title="Crée une copie de cette plante (même fiche d’entretien) pour une autre couleur ou un autre type"
              onClick={() => {
                const model = p.model || p.name;
                setP({ ...p, id: undefined, model, variant_of: p.variant_of || plant.id, variant_name: '', name: `${model} (nouvelle variété)`, stock_qty: 0, image_url: null, wiki_title: null, wiki_image: null, wiki_page: null });
              }}
            >
              🎨 Ajouter une variété
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}

export function PotForm({ pot, onClose, onSaved }) {
  const [p, setP] = useState({
    material: 'terre cuite', category: 'naturel', size: 'moyen', purchase_price: 0, stock_qty: '', color: '#c2673f', accent: '#ffffff',
    pattern: 'none', has_drainage: 1, in_shop: 1, ...pot,
  });
  const [error, setError] = useState('');
  const set = (k) => (e) => setP({ ...p, [k]: e.target.type === 'checkbox' ? (e.target.checked ? 1 : 0) : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.admin.savePot(p);
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={pot.id ? `Modifier : ${pot.name}` : 'Nouveau pot'} onClose={onClose}>
      <form className="form" onSubmit={save}>
        <div className="center"><PotPreview pot={p} showPlant={false} height={120} /></div>
        <div className="form-grid">
          <label>Nom *<input required value={p.name || ''} onChange={set('name')} /></label>
          <label>Catégorie
            <select value={p.category} onChange={set('category')}>
              {Object.entries(POT_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.long}</option>)}
            </select>
          </label>
          <label>Matière<input value={p.material} onChange={set('material')} /></label>
          <label>Taille<select value={p.size} onChange={set('size')}>{Object.entries(SIZES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label>Diamètre (cm)<input type="number" min="0" value={p.diameter_cm ?? ''} onChange={set('diameter_cm')} /></label>
          <label>Prix d’achat (DT)<input type="number" required step="0.1" min="0" value={p.purchase_price} onChange={set('purchase_price')} /></label>
          <label>Stock (vide = sur commande)<input type="number" min="0" value={p.stock_qty ?? ''} onChange={set('stock_qty')} /></label>
          <label>Modèle (même nom = couleurs au choix)<input value={p.model || ''} onChange={set('model')} placeholder="ex. Petit pot une couleur" /></label>
          <label>Nom de la couleur<input value={p.color_name || ''} onChange={set('color_name')} placeholder="ex. Bleu" /></label>
          <label>Couleur<input type="color" value={p.color} onChange={set('color')} /></label>
          <label>Couleur du motif<input type="color" value={p.accent || '#ffffff'} onChange={set('accent')} /></label>
          <label>Forme
            <select value={p.shape || 'cone'} onChange={set('shape')}>
              {Object.entries(POT_SHAPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Décor
            <select value={p.pattern || 'none'} onChange={set('pattern')}>
              {Object.entries(POT_PATTERNS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <label>Idéal avec (plantes séparées par |)<input value={p.best_for || ''} onChange={set('best_for')} placeholder="ex. Sansevieria|Kalanchoe|Cactus" /></label>
          <label className="toggle"><input type="checkbox" checked={!!p.has_drainage} onChange={set('has_drainage')} /> Trou de drainage</label>
          <label className="toggle"><input type="checkbox" checked={!!p.in_shop} onChange={set('in_shop')} /> Proposé aux clients</label>
        </div>
        <PhotoInput value={p.image_url} onChange={(url) => setP({ ...p, image_url: url })} />
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns end">
          {pot.id && (
            <button
              type="button"
              className="btn"
              title="Crée une copie de ce pot avec une autre couleur, regroupée sous le même modèle"
              onClick={() => {
                const model = p.model || p.name;
                setP({ ...p, id: undefined, model, color_name: '', name: `${model} — nouvelle couleur`, stock_qty: '', image_url: null });
              }}
            >
              🎨 Ajouter une couleur
            </button>
          )}
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}

export function PackForm({ pack, data, onClose, onSaved }) {
  const shopPlants = data.plants.filter((p) => p.in_shop);
  const shopPots = data.pots.filter((p) => p.in_shop);
  const [p, setP] = useState({ name: '', description: '', price: '', active: 1, featured: 0, image_url: null, pot_id: null, extra_cost: 3, ...pack, items: pack.items?.map(({ plant_id, pot_id, qty }) => ({ plant_id, pot_id, qty })) || [] });
  const [error, setError] = useState('');
  const coupe = !!p.pot_id; // coupe mixte : toutes les plantes dans un seul pot
  // Pour une coupe, toutes les plantes du dictionnaire sont possibles (à mettre « en boutique » pour la vendre)
  const plantChoices = coupe ? [...data.plants].sort((a, b) => (b.category === 'succulente') - (a.category === 'succulente') || a.name.localeCompare(b.name)) : shopPlants;
  const coupePots = data.pots.filter((x) => x.shape === 'bol' || x.material === 'verre' || /coupe|jardini|rondin|bocal/i.test(x.name));
  const plantOf = (it) => data.plants.find((x) => x.id === Number(it.plant_id));
  const potOf = data.pots.find((x) => x.id === Number(p.pot_id));
  const s = data.settings || {};
  const coupeBase = p.items.reduce((sum, it) => sum + (Number(plantOf(it)?.purchase_price) || 0) * it.qty, 0)
    + (Number(potOf?.purchase_price) || 0) + Number(s.substrate_cost || 0) + Number(p.extra_cost || 0) + Number(s.packaging_cost || 0);
  const coupeCost = Math.round((coupeBase * (1 + Number(s.overhead_pct || 0) / 100) + Number(s.labor_cost || 0)) * 100) / 100;
  const combo = (it) => data.combos.find((c) => c.plant_id === Number(it.plant_id) && c.pot_id === Number(it.pot_id));
  const cost = coupe ? coupeCost : p.items.reduce((s, it) => s + (combo(it)?.cost || 0) * it.qty, 0);
  const separate = coupe ? 0 : p.items.reduce((s, it) => s + (combo(it)?.price || 0) * it.qty, 0);
  const profit = Number(p.price || 0) - cost;
  const ready = p.stock_qty != null && p.stock_qty !== ''; // déjà montée : le stock des plantes ne compte pas
  const notInShop = coupe && !ready ? p.items.map(plantOf).filter((x) => x && !x.in_shop) : [];
  const setItem = (i, k, v) => setP({ ...p, items: p.items.map((it, j) => (j === i ? { ...it, [k]: Number(v) } : it)) });

  const save = async (e) => {
    e.preventDefault();
    try {
      await api.admin.savePack({ ...p, price: Number(p.price), pot_id: coupe ? Number(p.pot_id) : null, extra_cost: coupe ? Number(p.extra_cost) || 0 : 0 });
      onSaved();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <Modal title={pack.id ? `Modifier : ${pack.name}` : 'Nouveau pack ou coupe'} onClose={onClose} wide>
      <form className="form" onSubmit={save}>
        <div className="form-grid">
          <label>Nom *<input required value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="Pack découverte, Coffret cadeau…" /></label>
          <label>Prix du pack (DT) *<input required type="number" step="0.5" min="1" value={p.price} onChange={(e) => setP({ ...p, price: e.target.value })} /></label>
          <label>Déjà prête à la maison : nombre de pièces (vide = préparée à la commande)<input type="number" min="0" value={p.stock_qty ?? ''} onChange={(e) => setP({ ...p, stock_qty: e.target.value })} /></label>
          <label className="toggle"><input type="checkbox" checked={!!p.active} onChange={(e) => setP({ ...p, active: e.target.checked ? 1 : 0 })} /> Visible par les clients</label>
          <label className="toggle"><input type="checkbox" checked={!!p.featured} onChange={(e) => setP({ ...p, featured: e.target.checked ? 1 : 0 })} /> Mis en avant</label>
        </div>
        <label>Description<textarea rows={2} value={p.description || ''} onChange={(e) => setP({ ...p, description: e.target.value })} /></label>

        <label className="toggle">
          <input type="checkbox" checked={coupe} onChange={(e) => setP({ ...p, pot_id: e.target.checked ? (coupePots[0] || data.pots[0])?.id : null })} />
          🌵 Coupe mixte : toutes les plantes dans <strong>un seul pot</strong>
        </label>
        {coupe && (
          <div className="form-grid">
            <label>Pot de la coupe
              <select value={p.pot_id} onChange={(e) => setP({ ...p, pot_id: Number(e.target.value) })}>
                {coupePots.length > 0 && <optgroup label="Coupes et contenants">{coupePots.map((x) => <option key={x.id} value={x.id}>{x.name} — {money(x.purchase_price)}{x.has_drainage ? '' : ' (sans trou)'}</option>)}</optgroup>}
                <optgroup label="Autres pots">{data.pots.filter((x) => !coupePots.includes(x)).map((x) => <option key={x.id} value={x.id}>{x.name} — {money(x.purchase_price)}</option>)}</optgroup>
              </select>
            </label>
            <label>Déco en plus : sable, gravier, marbre, mousse (DT)<input type="number" step="0.5" min="0" value={p.extra_cost} onChange={(e) => setP({ ...p, extra_cost: e.target.value })} /></label>
          </div>
        )}
        {coupe && potOf && !potOf.has_drainage && <div className="notice warn">Ce contenant n’a pas de trou : couche de gravier au fond et arrosage à la cuillère, une fois par mois.</div>}

        <h3>{coupe ? 'Plantes de la coupe' : 'Contenu du pack'}</h3>
        {p.items.map((it, i) => (
          <div key={i} className="pack-row">
            <select value={it.plant_id} onChange={(e) => setItem(i, 'plant_id', e.target.value)}>
              {plantChoices.map((x) => <option key={x.id} value={x.id}>{x.name} (stock {x.stock_qty}{x.in_shop ? '' : ', hors boutique'})</option>)}
            </select>
            {!coupe && (
              <select value={it.pot_id} onChange={(e) => setItem(i, 'pot_id', e.target.value)}>
                {shopPots.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            )}
            <input type="number" min="1" value={it.qty} onChange={(e) => setItem(i, 'qty', e.target.value)} />
            <span className="muted small">{coupe ? `achat ${money((Number(plantOf(it)?.purchase_price) || 0) * it.qty)}` : `coût ${money(combo(it)?.cost || 0)}`}</span>
            <button type="button" className="icon-btn" onClick={() => setP({ ...p, items: p.items.filter((_, j) => j !== i) })}>🗑️</button>
          </div>
        ))}
        <button type="button" className="btn ghost" onClick={() => setP({ ...p, items: [...p.items, { plant_id: (coupe ? plantChoices : shopPlants)[0]?.id, pot_id: shopPots[0]?.id, qty: 1 }] })}>{coupe ? '+ Ajouter une plante' : '+ Ajouter une composition'}</button>
        {notInShop.length > 0 && (
          <div className="notice warn">Pas encore en boutique : {notInShop.map((x) => x.name).join(', ')}. Les clients verront la coupe « indisponible » tant que ces plantes ne sont pas en boutique et en stock (Coûts → Plantes).</div>
        )}

        <div className={`notice ${profit < 0 ? 'danger' : 'ok'}`}>
          Coût réel : <strong>{money(cost)}</strong> · Prix séparé : {money(separate)} · Bénéfice : <strong>{money(profit)}</strong>
          {Number(p.price) > 0 && ` (marge ${Math.round((profit / Number(p.price)) * 100)} %)`}
          {separate > Number(p.price || 0) && Number(p.price) > 0 && ` · le client économise ${money(separate - Number(p.price))}`}
        </div>
        <div>
          <strong className="small">📷 Photo du pack (optionnel)</strong>
          <PhotoInput value={p.image_url} onChange={(url) => setP({ ...p, image_url: url })} />
        </div>
        {error && <div className="notice danger">{error}</div>}
        <div className="row-btns end">
          <button type="button" className="btn ghost" onClick={onClose}>Annuler</button>
          <button className="btn primary">Enregistrer</button>
        </div>
      </form>
    </Modal>
  );
}
