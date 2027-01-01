const API_BASE = import.meta.env.VITE_API_BASE || '';

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const detail = data?.detail;
    let message = 'Request failed. Please try again.';
    if (typeof detail === 'string') {
      message = detail;
    } else if (Array.isArray(detail) && detail.length > 0) {
      message = detail.map((d) => d.msg || String(d)).join('; ');
    } else if (data?.error) {
      message = data.error;
    }
    const err = new Error(message);
    err.status = res.status;
    throw err;
  }

  return data;
}

export const api = {
  // Public
  getSite: () => request('/api/site'),
  getClients: () => request('/api/clients'),
  getService: (slug) => request(`/api/services/${encodeURIComponent(slug)}`),
  getPortfolio: (category) =>
    request(`/api/portfolio${category && category !== 'All' ? `?category=${encodeURIComponent(category)}` : ''}`),
  submitEnquiry: (payload) =>
    request('/api/enquiries', { method: 'POST', body: JSON.stringify(payload), keepalive: true }),

  // Auth
  me: () => request('/api/admin/me'),
  login: (username, password) =>
    request('/api/admin/login', { method: 'POST', body: JSON.stringify({ username, password }) }),
  logout: () => request('/api/admin/logout', { method: 'POST' }),
  changePassword: (current_password, new_password) =>
    request('/api/admin/change-password', {
      method: 'POST',
      body: JSON.stringify({ current_password, new_password }),
    }),

  // Dashboard & Settings
  getDashboard: () => request('/api/admin/dashboard'),
  updateSite: (payload) => request('/api/admin/site', { method: 'PUT', body: JSON.stringify(payload) }),

  // Services
  adminListServices: () => request('/api/admin/services'),
  adminCreateService: (payload) =>
    request('/api/admin/services', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateService: (id, payload) =>
    request(`/api/admin/services/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteService: (id) => request(`/api/admin/services/${id}`, { method: 'DELETE' }),

  // Industries
  adminListIndustries: () => request('/api/admin/industries'),
  adminCreateIndustry: (payload) =>
    request('/api/admin/industries', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdateIndustry: (id, payload) =>
    request(`/api/admin/industries/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeleteIndustry: (id) => request(`/api/admin/industries/${id}`, { method: 'DELETE' }),

  // Portfolio
  adminListPortfolio: () => request('/api/admin/portfolio'),
  adminCreatePortfolio: (payload) =>
    request('/api/admin/portfolio', { method: 'POST', body: JSON.stringify(payload) }),
  adminUpdatePortfolio: (id, payload) =>
    request(`/api/admin/portfolio/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  adminDeletePortfolio: (id) => request(`/api/admin/portfolio/${id}`, { method: 'DELETE' }),

  // Enquiries
  adminListEnquiries: (status = 'all') =>
    request(`/api/admin/enquiries?status=${encodeURIComponent(status)}`),
  adminUpdateEnquiry: (id, payload) =>
    request(`/api/admin/enquiries/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  adminDeleteEnquiry: (id) => request(`/api/admin/enquiries/${id}`, { method: 'DELETE' }),

  // Uploads
  uploadImage: (file) => {
    const fd = new FormData();
    fd.append('image', file);
    return request('/api/admin/upload', { method: 'POST', body: fd });
  },
  adminListUploads: () => request('/api/admin/uploads'),
  adminDeleteUpload: (id) => request(`/api/admin/uploads/${id}`, { method: 'DELETE' }),
};
