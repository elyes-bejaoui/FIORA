'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSearchParams } from '../router.jsx';
import { api } from '../api.js';
import PotPreview, { plantPhoto, previewLayout } from '../components/PotPreview.jsx';
import { TONES, buildCaption } from '../postCaptions.js';
import { money, siteUrl, inSeason, norm } from '../utils.js';

const STYLES = {
  vert: { label: 'Vert FIORA', bg: '#1f3d2b', bg2: '#2f5d40', text: '#f6f1e7', muted: '#c9d6c9', accent: '#e8a87c', card: '#f6f1e7' },
  creme: { label: 'Crème', bg: '#f6f1e7', bg2: '#ebe2cf', text: '#1f3d2b', muted: '#6d746c', accent: '#c2673f', card: '#fffdf8' },
  terre: { label: 'Terre cuite', bg: '#c2673f', bg2: '#a4532f', text: '#fff8f0', muted: '#f6dcc8', accent: '#1f3d2b', card: '#f6f1e7' },
};
const FORMATS = { carre: { label: 'Post carré (1080 × 1080)', w: 1080, h: 1080 }, story: { label: 'Story (1080 × 1920)', w: 1080, h: 1920 } };
const SERIF = '"Fraunces", Georgia, serif';
const SANS = 'Inter, "Segoe UI", system-ui, sans-serif';
const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

function loadImage(src, cors) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    if (cors) img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

const svgImage = (svg) => loadImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg));

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCover(ctx, img, x, y, w, h, r = 36) {
  const ratio = Math.max(w / img.width, h / img.height);
  const iw = img.width * ratio;
  const ih = img.height * ratio;
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
  ctx.restore();
}

/** Dessine une composition (plante + pot) dans le rectangle (x, y, w) — repère 200 × 240. */
async function drawComposition(ctx, { plant, pot, combo }, x, y, w) {
  const h = (w * 240) / 200;
  if (combo?.image_url) {
    const img = await loadImage(combo.image_url, false);
    if (img) return drawCover(ctx, img, x, y, w, h);
  }
  const k = w / 200;
  const L = previewLayout(plant, pot);
  const photoUrl = plantPhoto(plant);
  const photo = photoUrl ? await loadImage(photoUrl, !photoUrl.startsWith('/')) : null;

  if (photo) {
    // photo ronde aux bords fondus, comme dans l'aperçu de l'app
    const size = Math.round(L.R * 2 * k);
    const off = document.createElement('canvas');
    off.width = off.height = size;
    const o = off.getContext('2d');
    const ratio = Math.max(size / photo.width, size / photo.height);
    o.drawImage(photo, (size - photo.width * ratio) / 2, (size - photo.height * ratio) / 2, photo.width * ratio, photo.height * ratio);
    o.globalCompositeOperation = 'destination-in';
    const g = o.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.62, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    o.fillStyle = g;
    o.fillRect(0, 0, size, size);
    ctx.drawImage(off, x + (L.cx - L.R) * k, y + (L.photoCy - L.R) * k);
  } else {
    ctx.save();
    ctx.font = `${L.emojiSize * k}px ${EMOJI}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(plant?.emoji || '🌿', x + L.cx * k, y + (L.rimTop + L.emojiSize * 0.12) * k);
    ctx.restore();
  }
  const svg = renderToStaticMarkup(<PotPreview pot={pot} showPlant={false} height={240} />)
    .replace(/\sheight="[^"]*"/, '')
    .replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" `);
  const potImg = await svgImage(svg);
  if (potImg) ctx.drawImage(potImg, x, y, w, h);
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

async function render(canvas, o) {
  const F = FORMATS[o.format];
  const S = STYLES[o.style];
  canvas.width = F.w;
  canvas.height = F.h;
  const ctx = canvas.getContext('2d');
  try {
    await Promise.all([document.fonts.load(`700 80px Fraunces`), document.fonts.load(`600 40px Inter`)]);
  } catch {}

  // Fond
  const grad = ctx.createLinearGradient(0, 0, F.w, F.h);
  grad.addColorStop(0, S.bg);
  grad.addColorStop(1, S.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, F.w, F.h);
  // Feuilles décoratives discrètes
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = S.text;
  for (const [cx, cy, r, a] of [[F.w - 90, 140, 170, 0.6], [80, F.h - 180, 150, -0.5]]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, r, r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  const story = o.format === 'story';
  const pad = 70;
  // Logo + marque
  const logo = await loadImage('/images/logo.png', false);
  if (logo) ctx.drawImage(logo, pad, pad, 110, 110);
  ctx.fillStyle = S.text;
  ctx.font = `700 46px ${SERIF}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('FIORA', pad + 130, pad + 40);
  ctx.fillStyle = S.muted;
  ctx.font = `500 26px ${SANS}`;
  ctx.fillText('Plantes & décoration · Carthage', pad + 130, pad + 82);

  // Bandeau du ton
  ctx.font = `700 30px ${SANS}`;
  const tag = o.headline.toUpperCase();
  const tw = ctx.measureText(tag).width + 48;
  ctx.fillStyle = S.accent;
  roundRect(ctx, F.w - pad - tw, pad + 30, tw, 58, 29);
  ctx.fill();
  ctx.fillStyle = o.style === 'terre' ? '#fff' : S.bg === '#f6f1e7' ? '#fff' : S.bg;
  ctx.textAlign = 'center';
  ctx.fillText(tag, F.w - pad - tw / 2, pad + 60);
  ctx.textAlign = 'left';

  // Carte de la composition
  const cardTop = story ? 300 : 210;
  const cardH = story ? 1080 : 600;
  const cardW = F.w - pad * 2;
  ctx.fillStyle = S.card;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  roundRect(ctx, pad, cardTop, cardW, cardH, 44);
  ctx.fill();
  ctx.restore();

  if (o.photo) {
    // Ta vraie photo remplit la carte
    const img = await loadImage(o.photo, false);
    if (img) drawCover(ctx, img, pad + 14, cardTop + 14, cardW - 28, cardH - 28, 32);
  } else if (o.pack) {
    const items = o.pack.items.slice(0, 3);
    const each = Math.min(cardW / items.length - 20, story ? 420 : 300);
    const totalW = items.length * each + (items.length - 1) * 10;
    let x = pad + (cardW - totalW) / 2;
    const yy = cardTop + cardH - each * 1.2 - (story ? 60 : 20);
    for (const it of items) {
      const plant = o.data.plants.find((p) => p.id === it.plant_id);
      const pot = o.data.pots.find((p) => p.id === it.pot_id);
      const combo = o.data.combos.find((c) => c.plant_id === it.plant_id && c.pot_id === it.pot_id);
      await drawComposition(ctx, { plant, pot, combo }, x, yy, each);
      x += each + 10;
    }
  } else {
    const w = story ? 820 : 470;
    const h = (w * 240) / 200;
    await drawComposition(ctx, o, pad + (cardW - w) / 2, cardTop + (cardH - h) / 2 + (story ? 0 : 10), w);
  }

  // Prix (pastille)
  if (o.showPrice) {
    const r = story ? 120 : 98;
    const cx = F.w - pad - r + 20;
    const cy = cardTop + cardH - r + 30;
    ctx.fillStyle = '#c2673f';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.font = `700 ${story ? 84 : 68}px ${SERIF}`;
    ctx.fillText(String(o.price), cx, cy - 10);
    ctx.font = `700 ${story ? 34 : 28}px ${SANS}`;
    ctx.fillText('DT', cx, cy + (story ? 52 : 42));
    ctx.textAlign = 'left';
  }

  // Titre
  let y = cardTop + cardH + (story ? 110 : 80);
  ctx.fillStyle = S.text;
  ctx.font = `700 ${story ? 84 : 62}px ${SERIF}`;
  ctx.textBaseline = 'alphabetic';
  for (const line of wrap(ctx, o.title, F.w - pad * 2).slice(0, 2)) {
    ctx.fillText(line, pad, y);
    y += story ? 96 : 70;
  }
  ctx.fillStyle = S.muted;
  ctx.font = `500 ${story ? 40 : 32}px ${SANS}`;
  ctx.fillText(o.subtitle, pad, y - (story ? 20 : 18));

  // Pied
  ctx.fillStyle = S.muted;
  ctx.font = `600 ${story ? 36 : 28}px ${SANS}`;
  ctx.fillText('📩 Commande en message privé · FIORA', pad, F.h - (story ? 110 : 52));
}

export default function Publications() {
  const [params] = useSearchParams();
  const canvasRef = useRef(null);
  const [data, setData] = useState(null);
  const [kind, setKind] = useState(params.get('pack') ? 'pack' : 'compo');
  const [plantId, setPlantId] = useState(Number(params.get('plant')) || null);
  const [potId, setPotId] = useState(Number(params.get('pot')) || null);
  const [packId, setPackId] = useState(Number(params.get('pack')) || null);
  const [format, setFormat] = useState('carre');
  const [style, setStyle] = useState('vert');
  const [tone, setTone] = useState('nouveaute');
  const [lang, setLang] = useState('both');
  const [showPrice, setShowPrice] = useState(true);
  const [withLink, setWithLink] = useState(true);
  const [caption, setCaption] = useState('');
  const [drawing, setDrawing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [photo, setPhoto] = useState(null); // URL locale de ta vraie photo
  const [photoMsg, setPhotoMsg] = useState('');
  const [fb, setFb] = useState({ configured: false });
  const [fbState, setFbState] = useState(null); // null | 'confirm' | 'busy' | { url } | { error }
  const fileRef = useRef(null);
  useEffect(() => {
    api.admin.facebookStatus().then(setFb).catch(() => {});
  }, []);

  useEffect(() => {
    api.admin.overview().then((d) => {
      setData(d);
      const f = d.combos.find((c) => c.featured) || d.combos[0];
      if (!plantId && f) {
        setPlantId(f.plant_id);
        setPotId(f.pot_id);
      }
      if (!packId && d.packs[0]) setPackId(d.packs[0].id);
    });
  }, []);

  const plant = data?.plants.find((p) => p.id === plantId);
  const pot = data?.pots.find((p) => p.id === potId);
  const combo = data?.combos.find((c) => c.plant_id === plantId && c.pot_id === potId);
  const pack = kind === 'pack' ? data?.packs.find((p) => p.id === packId) : null;
  const base = siteUrl(data?.settings.public_url);
  const isLocal = /localhost|127\.0\.0\.1|192\.168\./.test(base);
  const link = withLink && !isLocal ? (pack ? `${base}/pack/${pack.id}` : plant && pot ? `${base}/c/${plant.id}/${pot.id}` : null) : null;
  const price = pack ? pack.price : combo?.price;

  // Ton conseillé automatiquement
  useEffect(() => {
    if (!plant || kind === 'pack') return;
    if (plant.stock_qty === 1) setTone('derniere');
    else if (inSeason(plant)) setTone('saison');
    else if (combo?.label && /cadeau/i.test(combo.label)) setTone('cadeau');
  }, [plantId, potId, kind]);

  const opts = useMemo(() => {
    if (!data) return null;
    if (kind === 'pack' && !pack) return null;
    if (kind === 'compo' && (!plant || !pot)) return null;
    return {
      data, format, style, showPrice, tone, pack, plant, pot, combo, price, photo,
      headline: TONES[tone].headline,
      title: pack ? pack.name : plant.name,
      subtitle: pack ? pack.items.map((i) => i.plant_name).join(' · ') : `En pot « ${pot.name} »`,
    };
  }, [data, kind, pack, plant, pot, combo, format, style, showPrice, tone, price, photo]);

  useEffect(() => {
    if (!opts || !canvasRef.current) return;
    let cancelled = false;
    setDrawing(true);
    // Dessin à part, puis copie : deux dessins lancés vite ne se mélangent plus
    const off = document.createElement('canvas');
    render(off, opts).then(() => {
      const c = canvasRef.current;
      if (cancelled || !c) return;
      c.width = off.width;
      c.height = off.height;
      c.getContext('2d').drawImage(off, 0, 0);
    }).finally(() => !cancelled && setDrawing(false));
    return () => { cancelled = true; };
  }, [opts]);

  useEffect(() => {
    if (!opts) return;
    setCaption(buildCaption({ ...opts, lang, link, showPrice, plants: data.plants }));
  }, [opts, lang, link]);

  const fileName = () => `fiora-${norm(opts?.title || 'publication').replace(/[^a-z0-9]+/g, '-')}-${format}.png`;

  const download = () => {
    try {
      const a = document.createElement('a');
      a.href = canvasRef.current.toDataURL('image/png');
      a.download = fileName();
      a.click();
    } catch {
      alert('Impossible d’exporter : la photo Wikipédia bloque l’export. Ajoute ta propre photo de la plante ou de la composition.');
    }
  };

  const share = async () => {
    try {
      const blob = await new Promise((ok) => canvasRef.current.toBlob(ok, 'image/png'));
      const file = new File([blob], fileName(), { type: 'image/png' });
      try {
        await navigator.clipboard.writeText(caption);
      } catch {}
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: caption });
      } else download();
    } catch {}
  };

  if (!data) return <div className="loading">Chargement…</div>;

  return (
    <div>
      <section className="hero">
        <h1>📣 Publications Facebook & Instagram</h1>
        <p>Choisis une composition : l’image et le texte se préparent tout seuls. Télécharge l’image, copie le texte, publie.</p>
      </section>

      <div className="pub-layout">
        <aside className="preview-card form pub-options">
          <div className="auth-tabs">
            <button type="button" className={kind === 'compo' ? 'active' : ''} onClick={() => setKind('compo')}>Composition</button>
            <button type="button" className={kind === 'pack' ? 'active' : ''} onClick={() => setKind('pack')} disabled={!data.packs.length}>Pack</button>
          </div>
          {kind === 'compo' ? (
            <>
              <label>Plante
                <select value={plantId || ''} onChange={(e) => setPlantId(Number(e.target.value))}>
                  {data.plants.filter((p) => p.in_shop).map((p) => <option key={p.id} value={p.id}>{p.emoji} {p.name} (stock {p.stock_qty})</option>)}
                </select>
              </label>
              <label>Pot
                <select value={potId || ''} onChange={(e) => setPotId(Number(e.target.value))}>
                  {data.pots.filter((p) => p.in_shop).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </label>
              {combo && <p className="small muted">Prix de vente : <strong>{money(combo.price)}</strong>{combo.image_url ? ' · 📷 ta photo réelle sera utilisée' : ''}</p>}
            </>
          ) : (
            <label>Pack
              <select value={packId || ''} onChange={(e) => setPackId(Number(e.target.value))}>
                {data.packs.map((p) => <option key={p.id} value={p.id}>{p.name} — {money(p.price)}</option>)}
              </select>
            </label>
          )}
          <label>Format
            <select value={format} onChange={(e) => setFormat(e.target.value)}>
              {Object.entries(FORMATS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label>Couleurs
            <div className="chips tight">
              {Object.entries(STYLES).map(([k, v]) => (
                <button type="button" key={k} className={style === k ? 'chip active' : 'chip'} onClick={() => setStyle(k)}>
                  <span className="sw" style={{ background: v.bg }} /> {v.label}
                </button>
              ))}
            </div>
          </label>
          <label>Message
            <select value={tone} onChange={(e) => setTone(e.target.value)}>
              {Object.entries(TONES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </label>
          <label>Langue du texte
            <select value={lang} onChange={(e) => setLang(e.target.value)}>
              <option value="both">Français + arabe</option>
              <option value="fr">Français</option>
              <option value="ar">Arabe</option>
            </select>
          </label>
          <label className="toggle"><input type="checkbox" checked={showPrice} onChange={(e) => setShowPrice(e.target.checked)} /> Afficher le prix</label>
          <label className="toggle"><input type="checkbox" checked={withLink} onChange={(e) => setWithLink(e.target.checked)} /> Ajouter le lien de commande</label>
          {withLink && isLocal && <p className="muted small">Le lien sera ajouté quand l’app sera en ligne (adresse à mettre dans Réglages).</p>}

          <div className="pub-photo">
            <strong>📷 Ta vraie photo</strong>
            <p className="muted small">Prends en photo ta plante : elle remplace l’illustration dans l’image.</p>
            {photo && <img src={photo} alt="" />}
            <div className="row-btns tight">
              <button type="button" className="btn" onClick={() => fileRef.current?.click()}>{photo ? 'Changer la photo' : '📷 Choisir une photo'}</button>
              {photo && <button type="button" className="btn ghost" onClick={() => { setPhoto(null); setPhotoMsg(''); }}>Retirer</button>}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setPhoto(URL.createObjectURL(f));
                setPhotoMsg('');
                e.target.value = '';
              }}
            />
            {photo && kind === 'compo' && plant && pot && (
              <button
                type="button"
                className="linklike small"
                onClick={async () => {
                  try {
                    const blob = await (await fetch(photo)).blob();
                    const { url } = await api.admin.upload(new File([blob], 'composition.jpg', { type: blob.type || 'image/jpeg' }));
                    await api.admin.setCompositionPhoto(plant.id, pot.id, url);
                    setPhotoMsg('✓ Photo enregistrée : les clients la verront aussi dans l’app.');
                  } catch (err) {
                    setPhotoMsg(err.message);
                  }
                }}
              >
                Enregistrer aussi comme photo de cette composition dans l’app
              </button>
            )}
            {photoMsg && <p className="small">{photoMsg}</p>}
          </div>
        </aside>

        <div className="pub-preview">
          <div className={`pub-canvas ${format}`}>
            <canvas ref={canvasRef} />
            {drawing && <span className="pub-busy">Création de l’image…</span>}
          </div>
          <div className="row-btns">
            <button className="btn primary" onClick={download}>⬇️ Télécharger l’image</button>
            <button className="btn" onClick={share}>📲 Partager (téléphone)</button>
            <button className="btn share-fb" onClick={() => setFbState(fb.configured ? 'confirm' : { help: true })}>📘 Publier sur ma page Facebook</button>
          </div>
          {fbState === 'confirm' && (
            <div className="notice fb-confirm">
              <strong>Publier maintenant sur ta page FIORA ?</strong>
              <p className="small">L’image ci-dessus et le texte de droite seront publiés tout de suite, visibles par tes abonnés.</p>
              <div className="row-btns tight">
                <button
                  className="btn share-fb"
                  onClick={async () => {
                    setFbState('busy');
                    try {
                      const blob = await new Promise((ok) => canvasRef.current.toBlob(ok, 'image/png'));
                      const r = await api.admin.facebookPublish(blob, caption);
                      setFbState({ url: r.url });
                    } catch (err) {
                      setFbState({ error: err.message });
                    }
                  }}
                >
                  Oui, publier
                </button>
                <button className="btn ghost" onClick={() => setFbState(null)}>Annuler</button>
              </div>
            </div>
          )}
          {fbState === 'busy' && <div className="notice">Publication en cours…</div>}
          {fbState?.url !== undefined && (
            <div className="notice ok">✅ Publié sur ta page ! {fbState.url && <a href={fbState.url} target="_blank" rel="noreferrer">Voir la publication →</a>}</div>
          )}
          {fbState?.error && <div className="notice danger">{fbState.error}</div>}
          {fbState?.help && (
            <div className="notice small">
              La publication directe n’est pas encore activée. Il faut ajouter <code>FB_PAGE_ID</code> et <code>FB_PAGE_TOKEN</code> dans <code>server/.env</code> (étapes dans le README, section « Publier sur Facebook »).
              En attendant : télécharge l’image et copie le texte, ou utilise « Partager » sur ton téléphone.
            </div>
          )}
        </div>

        <div className="preview-card form pub-text">
          <h3>Texte de la publication</h3>
          <textarea rows={18} value={caption} onChange={(e) => setCaption(e.target.value)} dir="auto" />
          <button
            className="btn primary"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(caption);
              } catch {}
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? '✓ Texte copié' : '📋 Copier le texte'}
          </button>
          <p className="muted small">Tu peux modifier le texte avant de le copier. Sur téléphone, « Partager » copie aussi le texte : colle-le dans Facebook.</p>
        </div>
      </div>
    </div>
  );
}
