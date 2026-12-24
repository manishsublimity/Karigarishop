import { useEffect, useState } from 'react';
import api from '../api/client';
import { ALL, merge } from './cms';

// One request per page per visit; the admin editor clears the cache after saving.
const cache = new Map(); // key -> { data, seo }
const pending = new Map();
const listeners = new Set();

export function loadContent(key) {
  if (cache.has(key)) return Promise.resolve(cache.get(key));
  if (!pending.has(key)) {
    pending.set(key, api.get(`/content/${key}`)
      .then((r) => { const v = { data: r.data.data || {}, seo: r.data.seo || {} }; cache.set(key, v); return v; })
      .catch(() => ({ data: {}, seo: {} }))
      .finally(() => pending.delete(key)));
  }
  return pending.get(key);
}

export function invalidateContent(key) {
  cache.delete(key);
  listeners.forEach((fn) => fn(key));
}

/** Content for a page/block, merged over its built-in defaults. `ready` = the saved version has loaded. */
export function useContent(key) {
  const defaults = ALL[key]?.defaults || {};
  const [state, setState] = useState(() => (cache.has(key) ? cache.get(key) : null));
  useEffect(() => {
    let live = true;
    const get = () => loadContent(key).then((v) => live && setState(v));
    get();
    const onChange = (k) => k === key && get();
    listeners.add(onChange);
    return () => { live = false; listeners.delete(onChange); };
  }, [key]);
  return { c: merge(defaults, state?.data), seo: state?.seo || {}, ready: Boolean(state) };
}

/** Path → content key, for per-page search settings. */
const PATH_KEYS = Object.fromEntries(Object.entries(ALL).filter(([, p]) => p.path).map(([k, p]) => [p.path, k]));
export const keyForPath = (path = '') => PATH_KEYS[path.split('?')[0]] || null;

/** Search settings saved for the page at `path` (title/description/keywords/image/noindex). */
export function usePageSeo(path) {
  const key = keyForPath(path);
  const [seo, setSeo] = useState(() => (key && cache.get(key)?.seo) || {});
  useEffect(() => {
    if (!key) { setSeo({}); return undefined; }
    let live = true;
    loadContent(key).then((v) => live && setSeo(v.seo || {}));
    return () => { live = false; };
  }, [key]);
  return seo;
}
