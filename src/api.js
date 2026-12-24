// Petit client HTTP pour l'API FIORA.
import { t } from './i18n.js';

const TOKEN_KEY = 'fiora-token';

export const session = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY) || '';
    } catch {
      return '';
    }
  },
  set: (t) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
    } catch {}
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {}
  },
};

async function request(method, url, body) {
  const headers = {};
  if (body !== undefined && !(body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = session.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, {
    method,
    headers,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(t(data.error) || `Erreur ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

const get = (u) => request('GET', u);

export const api = {
  catalog: () => get('/api/catalog'),
  dictionary: () => get('/api/dictionary'),
  plant: (id) => get(`/api/dictionary/${id}`),
  order: (payload) => request('POST', '/api/orders', payload),
  orderStatus: (id, k) => get(`/api/orders/${id}?k=${encodeURIComponent(k)}`),
  reviews: (plantId, limit = 12) => get(`/api/reviews?limit=${limit}${plantId ? `&plant_id=${plantId}` : ''}`),
  postReview: (p) => request('POST', '/api/reviews', p),
  requestPlant: (p) => request('POST', '/api/plant-requests', p),
  businessInfo: () => get('/api/business-info'),
  businessRequest: (p) => request('POST', '/api/business-requests', p),
  uploadReviewPhoto: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('POST', '/api/reviews/upload', fd);
  },

  auth: {
    config: () => get('/api/auth/config'),
    me: () => get('/api/auth/me'),
    register: (p) => request('POST', '/api/auth/register', p),
    login: (p) => request('POST', '/api/auth/login', p),
    google: (credential) => request('POST', '/api/auth/google', { credential }),
    logout: () => request('POST', '/api/auth/logout', {}),
    update: (p) => request('PUT', '/api/auth/me', p),
    myOrders: () => get('/api/auth/my-orders'),
    uploadAvatar: (file) => {
      const fd = new FormData();
      fd.append('image', file);
      return request('POST', '/api/auth/avatar', fd);
    },
    removeAvatar: () => request('DELETE', '/api/auth/avatar'),
  },

  admin: {
    overview: () => get('/api/admin/overview'),
    savePlant: (p) => (p.id ? request('PUT', `/api/admin/plants/${p.id}`, p) : request('POST', '/api/admin/plants', p)),
    deletePlant: (id) => request('DELETE', `/api/admin/plants/${id}`),
    savePot: (p) => (p.id ? request('PUT', `/api/admin/pots/${p.id}`, p) : request('POST', '/api/admin/pots', p)),
    deletePot: (id) => request('DELETE', `/api/admin/pots/${id}`),
    setPrice: (c) => request('PUT', '/api/admin/compositions', c),
    resetPrice: (plant_id, pot_id) => request('DELETE', `/api/admin/compositions?plant_id=${plant_id}&pot_id=${pot_id}`),
    setCompositionPhoto: (plant_id, pot_id, image_url) => request('PUT', '/api/admin/composition-photo', { plant_id, pot_id, image_url }),
    refreshPhotos: (force) => request('POST', '/api/admin/refresh-photos', { force }),
    saveSettings: (s) => request('PUT', '/api/admin/settings', s),
    orders: () => get('/api/admin/orders'),
    setOrderStatus: (id, status) => request('PATCH', `/api/admin/orders/${id}`, { status }),
    expenses: (period) => get(`/api/admin/expenses?period=${period}`),
    addExpense: (p) => request('POST', '/api/admin/expenses', p),
    deleteExpense: (id) => request('DELETE', `/api/admin/expenses/${id}`),
    priceHistory: (kind, id) => get(`/api/admin/price-history?${kind}_id=${id}`),
    facebookStatus: () => get('/api/admin/facebook/status'),
    facebookPublish: (blob, message) => {
      const fd = new FormData();
      fd.append('image', blob, 'fiora.png');
      fd.append('message', message);
      return request('POST', '/api/admin/facebook/publish', fd);
    },
    finance: (period) => get(`/api/admin/finance?period=${period}`),
    notifyReady: (id) => request('POST', `/api/admin/orders/${id}/notify-ready`, {}),
    testMail: (to) => request('POST', '/api/admin/mail/test', { to }),
    manualSale: (p) => request('POST', '/api/admin/orders/manual', p),
    setPaymentStatus: (id, payment_status) => request('PATCH', `/api/admin/orders/${id}`, { payment_status }),
    sales: (period) => get(`/api/admin/sales?period=${period}`),
    savePack: (p) => (p.id ? request('PUT', `/api/admin/packs/${p.id}`, p) : request('POST', '/api/admin/packs', p)),
    deletePack: (id) => request('DELETE', `/api/admin/packs/${id}`),
    reviews: () => get('/api/admin/reviews'),
    setReviewStatus: (id, status) => request('PATCH', `/api/admin/reviews/${id}`, { status }),
    deleteReview: (id) => request('DELETE', `/api/admin/reviews/${id}`),
    plantRequests: () => get('/api/admin/plant-requests'),
    resetPlantRequests: (plantId) => request('DELETE', `/api/admin/plant-requests/${plantId}`),
    businessRequests: () => get('/api/admin/business-requests'),
    updateBusinessRequest: (id, p) => request('PATCH', `/api/admin/business-requests/${id}`, p),
    deleteBusinessRequest: (id) => request('DELETE', `/api/admin/business-requests/${id}`),
    users: () => get('/api/admin/users'),
    user: (id) => get(`/api/admin/users/${id}`),
    updateUser: (id, p) => request('PATCH', `/api/admin/users/${id}`, p),
    deleteUser: (id) => request('DELETE', `/api/admin/users/${id}`),
    upload: (file) => {
      const fd = new FormData();
      fd.append('image', file);
      return request('POST', '/api/admin/upload', fd);
    },
  },
};
