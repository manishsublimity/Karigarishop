import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { inr } from '../api/client';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { sized } from '../lib/media';
import { swatch } from '../lib/colour';
import Icon from './Icon';

const NEW_DAYS = 21;

export function productBadges(p) {
  const badges = [];
  const off = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
  if (p.totalStock === 0) badges.push({ label: 'Sold out', tone: 'dark' });
  else if (p.totalStock <= p.lowStockThreshold) badges.push({ label: `Only ${p.totalStock} left`, tone: 'warn' });
  if (off > 0) badges.push({ label: `${off}% off`, tone: 'sale' });
  if (p.createdAt && Date.now() - new Date(p.createdAt) < NEW_DAYS * 864e5 && badges.length < 2) badges.push({ label: 'New', tone: 'brand' });
  return { badges: badges.slice(0, 2), off };
}

// the second photo shows on hover, so touch screens don't download it
const CAN_HOVER = window.matchMedia('(hover: hover)').matches;

export default function ProductCard({ product: p }) {
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const [picking, setPicking] = useState(false);
  const { badges, off } = productBadges(p);
  const [img1, img2] = p.images;
  const saved = wishlist.has(p._id);
  const available = (p.sizes || []).filter((s) => s.stock > 0);

  const add = (e, s) => {
    e.preventDefault();
    e.stopPropagation();
    addItem({ product: p._id, slug: p.slug, name: p.name, image: img1?.url, price: p.price, size: s.size, qty: 1, maxStock: s.stock });
    setPicking(false);
  };

  // One purchasable size (e.g. Free Size) → add straight away; otherwise show the size picker.
  const onQuickAdd = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (available.length === 1) add(e, available[0]);
    else setPicking(true);
  };

  const toggleWish = (e) => {
    e.preventDefault();
    e.stopPropagation();
    wishlist.toggle(p);
    toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist');
  };

  // Hover plays the product's own video (uploaded file) when it has one; otherwise the 2nd photo fades in.
  const video = (p.videos || []).find((v) => v.kind !== 'youtube');
  const hasYoutube = (p.videos || []).some((v) => v.kind === 'youtube');
  const vRef = useRef();
  const onEnter = () => {
    const v = vRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  };
  const onLeave = () => {
    setPicking(false);
    vRef.current?.pause();
  };
  const colour = p.color ? swatch(p.color) : null;

  return (
    <Link to={`/product/${p.slug}`} className={`pcard reveal ${img2 && !video ? 'has-alt' : ''} ${video ? 'has-video' : ''}`} onMouseEnter={onEnter} onMouseLeave={onLeave}>
      <div className="pcard-media">
        <img src={sized(img1?.url, 700)} alt={p.name} loading="lazy" className="pcard-img" />
        {video ? (
          // eslint-disable-next-line jsx-a11y/media-has-caption
          <video ref={vRef} className="pcard-video" src={video.url} muted loop playsInline preload="none" poster={sized(img1?.url, 700)} />
        ) : (
          img2 && CAN_HOVER && <img src={sized(img2.url, 700)} alt="" loading="lazy" className="pcard-img pcard-alt" />
        )}
        {(video || hasYoutube) && <span className="pcard-vbadge" aria-label="Has video"><Icon name="play" size={11} fill="currentColor" /> Video</span>}

        <div className="pcard-badges">
          {badges.map((b) => <span key={b.label} className={`badge badge-${b.tone}`}>{b.label}</span>)}
        </div>

        <button className={`pcard-wish ${saved ? 'on' : ''}`} onClick={toggleWish} aria-label={saved ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={saved}>
          <Icon name="heart" size={18} fill={saved ? 'currentColor' : 'none'} />
        </button>

        {available.length > 0 && (
          <div className={`pcard-action ${picking ? 'picking' : ''}`}>
            {picking ? (
              <div className="pcard-sizes" role="group" aria-label="Choose a size">
                {available.map((s) => (
                  <button key={s.size} onClick={(e) => add(e, s)} aria-label={`Add size ${s.size}`}>
                    {s.size === 'Free Size' ? 'Free' : s.size}
                  </button>
                ))}
              </div>
            ) : (
              <button className="pcard-add" onClick={onQuickAdd}>
                <Icon name="plus" size={16} /> Quick add
              </button>
            )}
          </div>
        )}
      </div>

      <div className="pcard-body">
        <h3 className="pcard-name">{p.name}</h3>
        {(p.color || p.subCategory) && (
          <span className="pcard-cat">
            {p.color && <span className="pcard-swatch" style={{ background: colour || 'var(--line)' }} aria-hidden="true" />}
            {p.color || p.subCategory}
            {p.color && p.subCategory && <span className="pcard-sub"> · {p.subCategory}</span>}
          </span>
        )}
        <div className="price">
          <span>{inr(p.price)}</span>
          {off > 0 && <s>{inr(p.mrp)}</s>}
          {off > 0 && <span className="price-off">{off}% off</span>}
        </div>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="pcard" aria-hidden="true">
      <div className="pcard-media skel" />
      <div className="pcard-body">
        <span className="skel skel-line" style={{ width: '75%' }} />
        <span className="skel skel-line" style={{ width: '40%' }} />
        <span className="skel skel-line" style={{ width: '30%' }} />
      </div>
    </div>
  );
}
