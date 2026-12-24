import { useEffect, useState } from 'react';

// Admin look & feel — saved per device. Mode: light / dark / auto (follows the phone or computer setting).
export const ACCENTS = [
  { key: 'terracotta', label: 'Terracotta', color: '#b4532a' },
  { key: 'indigo', label: 'Indigo', color: '#4f46e5' },
  { key: 'emerald', label: 'Emerald', color: '#0f8a5f' },
  { key: 'royal', label: 'Royal purple', color: '#7c3aed' },
  { key: 'rose', label: 'Rose', color: '#d6336c' },
  { key: 'ocean', label: 'Ocean blue', color: '#0b6fb8' },
  { key: 'amber', label: 'Amber gold', color: '#b7791f' },
  { key: 'teal', label: 'Teal', color: '#0f7c7c' },
  { key: 'crimson', label: 'Crimson', color: '#c0262d' },
  { key: 'forest', label: 'Forest', color: '#3f6b2a' },
  { key: 'graphite', label: 'Graphite', color: '#3a3a44' },
];
const KEY = 'adm-theme';
const read = () => { try { return { mode: 'light', accent: 'terracotta', ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { return { mode: 'light', accent: 'terracotta' }; } };
const listeners = new Set();

export function setAdminTheme(patch) {
  const next = { ...read(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private mode */ }
  listeners.forEach((fn) => fn(next));
}

export function useAdminTheme() {
  const [t, setT] = useState(read);
  const [sysDark, setSysDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    listeners.add(setT);
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    const on = (e) => setSysDark(e.matches);
    mq?.addEventListener?.('change', on);
    return () => { listeners.delete(setT); mq?.removeEventListener?.('change', on); };
  }, []);
  return { ...t, dark: t.mode === 'dark' || (t.mode === 'auto' && sysDark) };
}
