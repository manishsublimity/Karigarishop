import { useEffect, useState } from 'react';
import api from '../api/client';

// Header mega-menu data (categories → sub-categories / styles with counts), fetched once per page load.
let cache = null;
let pending = null;

// retried a few times — if the server is busy for a moment, the header still gets its categories
const load = (tries = 4) => api.get('/products/menu').then((r) => (cache = r.data)).catch(() => (
  tries > 1 ? new Promise((ok) => setTimeout(ok, 1500)).then(() => load(tries - 1)) : null
));

export function useMenu() {
  const [data, setData] = useState(cache);
  useEffect(() => {
    if (cache) return undefined;
    let live = true;
    pending ||= load().then((d) => { if (!d) pending = null; return d; });
    pending.then((d) => live && d && setData(d));
    return () => { live = false; };
  }, []);
  return data;
}

export const shopLink = (q) => `/shop?${new URLSearchParams(Object.entries(q).filter(([, v]) => v)).toString()}`;
