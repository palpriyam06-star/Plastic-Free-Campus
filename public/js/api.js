const API_BASE = '/api';

const api = {
  getToken() {
    return localStorage.getItem('ecocampus_token');
  },

  setSession(token, user) {
    localStorage.setItem('ecocampus_token', token);
    localStorage.setItem('ecocampus_user', JSON.stringify(user));
  },

  clearSession() {
    localStorage.removeItem('ecocampus_token');
    localStorage.removeItem('ecocampus_user');
  },

  getUser() {
    try {
      const raw = localStorage.getItem('ecocampus_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  async request(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (!(options.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }

    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  },

  get(path) {
    return this.request(path, { method: 'GET' });
  },

  post(path, body) {
    return this.request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body)
    });
  },

  patch(path, body) {
    return this.request(path, {
      method: 'PATCH',
      body: JSON.stringify(body)
    });
  },

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  }
};
