import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { inr } from '../api/client';
import { sized } from '../lib/media';
import Icon from './Icon';

const POPULAR = ['Suit', 'Saree', 'Anarkali', 'Blazer', 'Gown', 'Kurta'];

export default function SearchOverlay({ open, onClose }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return undefined;
    setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  // debounced live search
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) return setResults([]);
    setLoading(true);
    const t = setTimeout(() => {
      api
        .get('/products', { params: { keyword: term, limit: 6 } })
        .then((r) => setResults(r.data.products))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const go = (term) => {
    onClose();
    setQ('');
    navigate(`/shop?keyword=${encodeURIComponent(term)}`);
  };

  if (!open) return null;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search">
      <div className="search-panel">
        <div className="container">
          <form className="search-bar" onSubmit={(e) => { e.preventDefault(); if (q.trim()) go(q.trim()); }}>
            <Icon name="search" size={22} />
            <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search suits, sarees, anarkalis…" aria-label="Search products" />
            <button type="button" className="icon-btn" aria-label="Close search" onClick={onClose}><Icon name="close" /></button>
          </form>

          {q.trim().length < 2 ? (
            <div className="search-suggest">
              <span className="eyebrow">Popular searches</span>
              <div className="chips">
                {POPULAR.map((p) => <button key={p} className="chip" onClick={() => go(p)}>{p}</button>)}
              </div>
            </div>
          ) : (
            <div className="search-results">
              {loading && <p className="muted">Searching…</p>}
              {!loading && !results.length && <p className="muted">No matches for “{q}”. Try another term.</p>}
              {results.map((p) => (
                <Link key={p._id} to={`/product/${p.slug}`} className="search-item" onClick={onClose}>
                  <img src={sized(p.images[0]?.url, 160)} alt="" />
                  <span>
                    <strong>{p.name}</strong>
                    <span className="muted small">{p.subCategory || p.category}</span>
                  </span>
                  <span className="price">{inr(p.price)}</span>
                </Link>
              ))}
              {results.length > 0 && (
                <button className="link-arrow" onClick={() => go(q.trim())}>
                  See all results <Icon name="arrowRight" size={16} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="search-scrim" onClick={onClose} />
    </div>
  );
}
