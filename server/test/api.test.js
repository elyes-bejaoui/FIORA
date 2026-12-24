// Vérifie l'API sur une base neuve et temporaire : ni server/.env, ni ta base, ni Internet ne sont utilisés.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import Database from 'libsql';

// À régler avant de charger le serveur : db.js lit ces variables à l'import.
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fiora-test-'));
fs.writeFileSync(path.join(dir, 'vide.env'), '');
for (const k of ['VERCEL', 'TURSO_DATABASE_URL', 'BLOB_READ_WRITE_TOKEN', 'SMTP_HOST', 'SMTP_USER', 'SMTP_PASS', 'KONNECT_API_KEY', 'D17_PHONE', 'FB_PAGE_ID', 'FB_PAGE_TOKEN']) delete process.env[k];
Object.assign(process.env, {
  DOTENV_CONFIG_PATH: path.join(dir, 'vide.env'), FIORA_DATA_DIR: dir, ADMIN_EMAILS: 'patron@test.tn,second@test.tn',
  GOOGLE_CLIENT_ID: 'google-test', FLOUCI_PUBLIC_KEY: 'x', FLOUCI_PRIVATE_KEY: 'x', PUBLIC_URL: 'http://fiora.test',
});

let outside = []; // appels vers Internet, tous simulés
globalThis.fetch = async (url, opts) => {
  url = String(url);
  outside.push(url);
  if (url.includes('oauth2.googleapis.com')) {
    const email = decodeURIComponent(url.split('id_token=')[1]);
    return Response.json({ aud: 'google-test', iss: 'accounts.google.com', email, email_verified: 'true', sub: `g-${email}`, name: 'Test' });
  }
  if (url.endsWith('/generate_payment')) return Response.json({ result: { success: true, payment_id: 'REF1', link: 'https://flouci.test/REF1' } });
  if (url.endsWith('/verify_payment/REF1')) return Response.json({ success: true, result: { status: 'SUCCESS', amount: 1e9 } });
  throw new Error('Internet coupé pendant les tests');
};

const { createApi, prepareDb } = await import('../src/app.js');
const { serveUpload } = await import('../src/uploads.js');
const { tunisDay } = await import('../src/util.js');
const db = prepareDb(new Database(':memory:'));
const api = createApi(db);
let crashed = null;
process.on('unhandledRejection', (e) => { crashed = e; });

async function call(method, url, { body, token } = {}) {
  const form = body instanceof FormData;
  const res = url.startsWith('/uploads/') ? serveUpload(url.slice(9)) : await api(new Request(`http://fiora.test${url}`, {
    method,
    headers: { ...(body && !form && { 'Content-Type': 'application/json' }), ...(token && { Authorization: `Bearer ${token}` }) },
    body: form ? body : body && JSON.stringify(body),
  }));
  const raw = await res.text();
  let data = raw;
  try { data = JSON.parse(raw); } catch {}
  return { status: res.status, data, headers: res.headers };
}
const register = (email) => call('POST', '/api/auth/register', { body: { name: 'Test', email, password: 'motdepasse' } });
const orderRow = (id) => db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
function secretKeys(v, found = []) {
  if (Array.isArray(v)) v.forEach((x) => secretKeys(x, found));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) { if (/cost|profit|purchase_price/.test(k)) found.push(k); secretKeys(x, found); }
  return found;
}

let admin, client, combo;
test.before(async () => {
  admin = (await register('patron@test.tn')).data;
  client = (await register('client@test.tn')).data;
  db.prepare('UPDATE plants SET stock_qty = 50 WHERE in_shop = 1').run();
  combo = (await call('GET', '/api/catalog')).data.combos[0];
});
test.after(() => {
  db.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

const order = (extra = {}, token = client.token) =>
  call('POST', '/api/orders', { token, body: { customer_name: 'Client', phone: '20123456', items: [{ plant_id: combo.plant_id, pot_id: combo.pot_id, qty: 1 }], ...extra } });

test('une base neuve se crée en entier', () => {
  const count = (t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  assert.ok(count('plants') > 100 && count('pots') > 40 && count('packs') > 5);
  assert.equal(db.prepare("SELECT value FROM settings WHERE key = 'data_version'").get().value, '20');
});

test('les routes publiques et admin répondent', async () => {
  for (const u of ['/api/health', '/api/catalog', '/api/dictionary', '/api/dictionary/1', '/api/reviews', '/api/business-info', '/api/auth/config']) assert.equal((await call('GET', u)).status, 200, u);
  for (const u of ['/api/admin/overview', '/api/admin/orders', '/api/admin/users', '/api/admin/sales', '/api/admin/reviews', '/api/admin/finance']) {
    assert.equal((await call('GET', u)).status, 401, u);
    assert.equal((await call('GET', u, { token: client.token })).status, 403, u);
    assert.equal((await call('GET', u, { token: admin.token })).status, 200, u);
  }
});

test('S1 : un mot de passe ne suffit plus à devenir admin, sauf pour le premier', async () => {
  assert.equal(admin.user.role, 'admin');
  assert.equal((await register('second@test.tn')).data.user.role, 'client');
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'second@test.tn', password: 'motdepasse' } })).data.user.role, 'client');
});

test('S7 : devenir admin par Google annule le mot de passe et les sessions d’avant', async () => {
  const old = (await call('POST', '/api/auth/login', { body: { email: 'second@test.tn', password: 'motdepasse' } })).data.token;
  const google = await call('POST', '/api/auth/google', { body: { credential: 'second@test.tn' } });
  assert.equal(google.data.user.role, 'admin');
  assert.equal((await call('GET', '/api/auth/me', { token: old })).data.user, null);
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'second@test.tn', password: 'motdepasse' } })).status, 401);
  // Un client normal, lui, garde son mot de passe.
  await call('POST', '/api/auth/google', { body: { credential: 'client@test.tn' } });
  assert.equal((await call('POST', '/api/auth/login', { body: { email: 'client@test.tn', password: 'motdepasse' } })).status, 200);
});

test('S2 et S3 : l’adresse de retour ne peut pas changer le paiement', async () => {
  const { id, key } = (await order()).data;
  const back = () => call('GET', `/api/payments/return?order=${id}&k=${key}&payment_ref=AUTRE`);
  outside = [];
  db.prepare("UPDATE orders SET payment_method = 'flouci' WHERE id = ?").run(id);
  assert.equal((await back()).status, 302);
  assert.equal(orderRow(id).payment_status, 'a_payer');
  assert.equal(orderRow(id).payment_ref, null);
  db.prepare("UPDATE orders SET payment_method = 'livraison', payment_status = 'paye' WHERE id = ?").run(id);
  await back();
  assert.equal(orderRow(id).payment_status, 'paye');
  assert.deepEqual(outside, []);
});

test('un vrai paiement Flouci est toujours confirmé au retour', async () => {
  const { id, key, pay_url } = (await order({ payment_method: 'flouci' })).data;
  assert.equal(pay_url, 'https://flouci.test/REF1');
  await call('GET', `/api/payments/return?order=${id}&k=${key}&payment_id=REF1`);
  assert.equal(orderRow(id).payment_status, 'paye');
});

test('S4 : des champs qui ne sont pas du texte n’arrêtent pas le serveur', async () => {
  assert.equal((await order({ customer_name: 123, phone: 20123456, city: 5, note: {} })).status, 201);
  assert.equal((await order({ customer_name: null })).status, 400);
  assert.equal(crashed, null);
});

test('S5 : aucun coût d’achat n’est envoyé aux clients', async () => {
  const created = (await order()).data;
  const answers = {
    created, catalog: (await call('GET', '/api/catalog')).data, dictionary: (await call('GET', '/api/dictionary')).data,
    tracking: (await call('GET', `/api/orders/${created.id}?k=${created.key}`)).data, mine: (await call('GET', '/api/auth/my-orders', { token: client.token })).data,
  };
  assert.ok(answers.mine.length && answers.tracking.items.length && answers.catalog.packs.some((p) => p.is_coupe));
  for (const [name, data] of Object.entries(answers)) assert.deepEqual(secretKeys(data), [], name);
});

test('S6 : une page web déguisée en photo n’est jamais servie comme page', async () => {
  const body = new FormData();
  body.append('image', new Blob(['<script>1</script>'], { type: 'image/png' }), 'piege.html');
  const { data } = await call('POST', '/api/reviews/upload', { token: client.token, body });
  assert.match(data.url, /\.png$/);
  const img = await call('GET', data.url);
  assert.equal(img.headers.get('content-type'), 'image/png');
  assert.equal(img.headers.get('x-content-type-options'), 'nosniff');
  fs.writeFileSync(path.join(dir, 'uploads', 'ancien.html'), 'x');
  assert.equal((await call('GET', '/uploads/ancien.html')).status, 404);
});

test('F1 : les photos Vercel Blob sont acceptées dans les avis, pas les autres sites', async () => {
  const review = (image_url) => call('POST', '/api/reviews', { token: client.token, body: { rating: 5, comment: 'ok', image_url } });
  assert.equal((await review('https://abc123.public.blob.vercel-storage.com/uploads/1-a.jpg')).status, 201);
  assert.equal((await review('/uploads/1-a.jpg')).status, 201);
  assert.equal((await review('https://autre-site.com/uploads/1-a.jpg')).status, 400);
});

test('S9 : réglages enregistrés en entier ou pas du tout, inscriptions limitées', async () => {
  const save = (body) => call('PUT', '/api/admin/settings', { token: admin.token, body });
  assert.equal((await save({ substrate_cost: 9, markup: -1 })).status, 400);
  assert.notEqual(db.prepare("SELECT value FROM settings WHERE key = 'substrate_cost'").get().value, '9');
  assert.equal((await save({ substrate_cost: 2, markup: 1.7 })).data.substrate_cost, 2);
  let last;
  for (let i = 0; i < 11; i++) last = await register(`spam${i}@test.tn`);
  assert.equal(last.status, 429);
});

test('les demandes mal formées sont refusées sans erreur serveur', async () => {
  const json = async (raw) => (await api(new Request('http://fiora.test/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: raw }))).status;
  assert.equal(await json('{cassé'), 400);
  assert.equal(await json('null'), 400);
  assert.equal(await json(`"${'x'.repeat(1024 * 1024)}"`), 413);
  assert.equal((await call('GET', '/api/dictionary/%E0%A4%A')).status, 400);
  assert.equal((await call('GET', '/api/nimporte')).status, 404);
  assert.equal((await call('GET', '/api/admin/nimporte')).status, 401);
  assert.equal((await call('POST', '/api/catalog')).status, 404);
});

test('photos : trop lourdes, d’un autre type ou hors du dossier, elles sont refusées', async () => {
  const send = (blob) => { const body = new FormData(); body.append('image', blob, 'a.png'); return call('POST', '/api/reviews/upload', { token: client.token, body }); };
  assert.equal((await send(new Blob(['x'], { type: 'text/html' }))).status, 400);
  assert.equal((await send(new Blob([new Uint8Array(7 * 1024 * 1024)], { type: 'image/png' }))).status, 400);
  assert.equal((await send(new Blob(['x'], { type: 'image/png' }))).status, 201);
  for (const name of ['../fiora.db', '..%5Cfiora.db', '../vide.png', 'absente.png']) assert.equal(serveUpload(name).status, 404, name);
});

test('un pot épuisé ne peut pas être commandé, un pot sur commande oui', async () => {
  const pot = db.prepare('SELECT stock_qty FROM pots WHERE id = ?').get(combo.pot_id);
  const setStock = (n) => db.prepare('UPDATE pots SET stock_qty = ? WHERE id = ?').run(n, combo.pot_id);
  setStock(0);
  const refused = await order();
  assert.equal(refused.status, 400);
  assert.match(refused.data.error, /Stock insuffisant/);
  setStock(null);
  assert.equal((await order()).status, 201);
  setStock(pot.stock_qty);
});

test('cadeau : le message et la date de livraison sont gardés, une mauvaise date est refusée', async () => {
  const { id, key } = (await order({ gift_wrap: true, gift_message: 'Joyeux anniversaire\nSarra', delivery_date: tunisDay(1) })).data;
  const seen = (await call('GET', `/api/orders/${id}?k=${key}`)).data;
  assert.equal(seen.gift_message, 'Joyeux anniversaire\nSarra');
  assert.equal(seen.delivery_date, tunisDay(1));
  for (const d of [tunisDay(0), '2020-02-14', '2027-02-31', 'demain', tunisDay(400)]) assert.equal((await order({ delivery_date: d })).status, 400, d);
  assert.equal((await order({ delivery_date: '' })).status, 201);
});

test('Elyssa : une pièce déjà montée se vend une fois, sans toucher au stock des plantes', async () => {
  const find = async () => (await call('GET', '/api/catalog')).data.packs.find((p) => p.name === 'Elyssa');
  const plants = () => db.prepare('SELECT SUM(stock_qty) AS n FROM plants').get().n;
  const status = (id, s) => call('PATCH', `/api/admin/orders/${id}`, { token: admin.token, body: { status: s } });
  const pk = await find();
  assert.equal(pk.price, 70);
  assert.equal(pk.available, true);
  assert.equal((await order({ items: [{ pack_id: pk.id, qty: 2 }] })).status, 400);
  const before = plants();
  const { id, total } = (await order({ items: [{ pack_id: pk.id, qty: 1 }] })).data;
  assert.equal(total, 70);
  await status(id, 'confirmée');
  assert.equal((await find()).available, false);
  assert.equal((await order({ items: [{ pack_id: pk.id, qty: 1 }] })).status, 400);
  assert.equal(plants(), before);
  await status(id, 'annulée');
  assert.equal((await find()).available, true);
});
