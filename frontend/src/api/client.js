import axios from 'axios';

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    // server restarting / waking up (free hosting sleeps): quietly retry reads a few times.
    // Only when the server itself didn't answer — a real API error comes with a { message }.
    const cfg = err.config;
    const status = err.response?.status;
    const noAnswer = !err.response || ([502, 503, 504].includes(status)) || (status === 500 && !err.response.data?.message);
    if (cfg && (cfg.method || 'get') === 'get' && noAnswer && (cfg.__tries || 0) < 4) {
      cfg.__tries = (cfg.__tries || 0) + 1;
      return new Promise((ok) => setTimeout(ok, 800 * cfg.__tries)).then(() => api(cfg));
    }
    if (err.response?.status === 401 && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      window.dispatchEvent(new Event('auth:logout'));
    }
    return Promise.reject(err);
  }
);

export const errMsg = (err) => err?.response?.data?.message || err?.message || 'Something went wrong';

export const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default api;
