// =====================================================================
// Relie les routes FIORA (req, res, next) aux Route Handlers de Next.js (Request → Response).
// =====================================================================
const compile = (p) => new RegExp(`^${p.replace(/:(\w+)/g, '(?<$1>[^/]+)')}/?$`, 'i');

/** Lance une étape ; renvoie true si elle a répondu, false si elle passe la main avec next(). */
async function step(fn, req, res) {
  let passed = false, error;
  await fn(req, res, (e) => { passed = true; error = e; });
  if (error) throw error;
  return !passed;
}

/** Liste de routes. use(…) accepte des fonctions ou d'autres Router, avec ou sans préfixe. */
export function Router() {
  const layers = [];
  const r = async (req, res, next) => {
    for (const { method, re, prefix, fns } of layers) {
      const path = req.path;
      if (method) {
        const m = method === req.method && path.match(re);
        if (!m) continue;
        try {
          req.params = Object.fromEntries(Object.entries(m.groups ?? {}).map(([k, v]) => [k, decodeURIComponent(v)]));
        } catch {
          return res.status(400).json({ error: 'Adresse invalide' });
        }
      } else if (prefix) {
        if (path !== prefix && !path.startsWith(`${prefix}/`)) continue;
        req.path = path.slice(prefix.length) || '/';
      }
      let done = false;
      for (const fn of fns) if ((done = await step(fn, req, res))) break;
      req.path = path;
      if (done) return;
    }
    next();
  };
  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    r[method.toLowerCase()] = (path, ...fns) => { layers.push({ method, re: compile(path), fns }); };
  }
  r.use = (first, ...rest) => {
    layers.push(typeof first === 'string' ? { prefix: first, fns: rest } : { fns: [first, ...rest] });
  };
  return r;
}

/** Lit le corps d'une requête sans jamais dépasser max octets (null si c'est trop gros). */
export async function readBody(request, max) {
  if (Number(request.headers.get('content-length')) > max) return null;
  const chunks = [];
  let size = 0;
  for await (const c of request.body ?? []) {
    if ((size += c.length) > max) return null;
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

const fail = (status, error) => Response.json({ error }, { status });

/** Transforme un Router en fonction Request → Response. */
export const toHandler = (router) => async (request) => {
  const url = new URL(request.url);
  const get = (name) => request.headers.get(name) ?? undefined;
  const req = {
    request, get, method: request.method, path: url.pathname, params: {}, body: {},
    query: Object.fromEntries(url.searchParams),
    // Dernière adresse de la liste : celle qu'ajoute l'hébergeur, pas celle que le visiteur annonce.
    ip: get('x-forwarded-for')?.split(',').at(-1).trim() ?? '',
    protocol: get('x-forwarded-proto')?.split(',')[0].trim() || url.protocol.slice(0, -1),
  };

  let response = null, status = 200;
  const headers = new Headers({ 'Cache-Control': 'no-store' });
  const res = {
    status: (s) => { status = s; return res; },
    json: (data) => { response = Response.json(data, { status, headers }); },
    send: (html) => {
      headers.set('Content-Type', 'text/html; charset=utf-8');
      response = new Response(html, { status, headers });
    },
    redirect: (to) => {
      headers.set('Location', to);
      response = new Response(null, { status: 302, headers });
    },
  };

  try {
    if (/^application\/json\b/i.test(get('content-type') || '')) {
      const raw = await readBody(request, 1024 * 1024);
      if (!raw) return fail(413, 'Envoi trop volumineux');
      try { req.body = raw.length ? JSON.parse(raw) : {}; } catch { return fail(400, 'Demande illisible'); }
      if (!req.body || typeof req.body !== 'object') return fail(400, 'Demande illisible');
    }
    await router(req, res, () => res.status(404).json({ error: 'Route inconnue' }));
    if (!response) throw new Error(`Route sans réponse : ${request.method} ${url.pathname}`);
    return response;
  } catch (err) {
    console.error(err);
    return fail(500, 'Erreur serveur');
  }
};
