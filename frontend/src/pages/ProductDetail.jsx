import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { inr } from '../api/client';
import { useCart, FREE_SHIPPING_ABOVE } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import Icon from '../components/Icon';
import Loader from '../components/Loader';
import ProductRail from '../components/ProductRail';
import { productBadges } from '../components/ProductCard';
import { QtyStepper } from '../components/CartDrawer';
import { Accordion, Breadcrumbs, EmptyState, Modal, SectionHead, SIZE_CHART } from '../components/ui';
import { sized } from '../lib/media';
import { useSeo, productLd, breadcrumbLd } from '../lib/seo';
import ProductReviews from '../components/ProductReviews';

const fmtDate = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const addDays = (n) => new Date(Date.now() + n * 864e5);

const ytThumb = (url = '') => {
  const id = /(?:v=|youtu\.be\/|shorts\/|embed\/)([\w-]{11})/.exec(url)?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : null;
};

/** Images + product videos in one gallery (always in true colour). */
function Gallery({ images, videos = [], name }) {
  const items = [...images.map((m) => ({ ...m, type: 'image' })), ...videos.map((v) => ({ ...v, type: 'video' }))];
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);
  const ref = useRef();
  const touchX = useRef(null);
  const many = items.length > 1;
  const current = items[active] || items[0];

  useEffect(() => setActive(0), [images, videos]);

  const go = (dir) => {
    setZoom(null);
    setActive((a) => (a + dir + items.length) % items.length);
  };

  const onMove = (e) => {
    if (e.pointerType === 'touch' || current?.type !== 'image') return;
    const r = ref.current.getBoundingClientRect();
    setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };

  const onKey = (e) => {
    if (!many) return;
    if (e.key === 'ArrowRight') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };

  const onTouchStart = (e) => (touchX.current = e.touches[0].clientX);
  const onTouchEnd = (e) => {
    if (touchX.current == null || !many || current?.type === 'video') return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    touchX.current = null;
  };

  return (
    <div className="gallery">
      {many && (
        <div className="gallery-thumbs">
          {items.map((it, i) => (
            <button key={it.public_id || it.url} className={`${i === active ? 'active' : ''} ${it.type === 'video' ? 'is-video' : ''}`} onClick={() => { setZoom(null); setActive(i); }} aria-label={it.type === 'video' ? `Video ${i - images.length + 1}` : `Image ${i + 1}`}>
              {it.type === 'image' ? (
                <img src={sized(it.url, 160)} alt="" />
              ) : (
                <>
                  {ytThumb(it.url) ? <img src={ytThumb(it.url)} alt="" /> : <span className="thumb-video-bg" />}
                  <span className="thumb-play"><Icon name="play" size={14} fill="currentColor" /></span>
                </>
              )}
            </button>
          ))}
        </div>
      )}
      <div
        className={`gallery-main ${current?.type === 'video' ? 'is-video' : ''}`}
        ref={ref}
        tabIndex={many ? 0 : undefined}
        onKeyDown={onKey}
        onPointerMove={onMove}
        onPointerLeave={() => setZoom(null)}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        aria-label={many ? `${name} — item ${active + 1} of ${items.length}. Use arrow keys to browse.` : name}
      >
        {current?.type === 'video' ? (
          <div className="gallery-video">
            {current.kind === 'youtube' ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${/(?:v=|youtu\.be\/)([\w-]{11})/.exec(current.url)?.[1]}?rel=0`}
                title={`${name} video`}
                allow="encrypted-media; picture-in-picture"
                allowFullScreen
              />
            ) : (
              // eslint-disable-next-line jsx-a11y/media-has-caption
              <video key={current.url} src={current.url} controls playsInline preload="metadata" />
            )}
          </div>
        ) : (
          <img
            key={active}
            src={sized(current?.url, 1200)}
            alt={`${name} — image ${active + 1}`}
            style={zoom ? { transform: 'scale(1.8)', transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
          />
        )}
        {many && (
          <>
            <button className="gallery-arrow prev" onClick={() => go(-1)} aria-label="Previous"><Icon name="arrowLeft" size={18} /></button>
            <button className="gallery-arrow next" onClick={() => go(1)} aria-label="Next"><Icon name="arrowRight" size={18} /></button>
            <span className="gallery-count">{active + 1} / {items.length}{videos.length > 0 && <> · <Icon name="video" size={13} /> {videos.length}</>}</span>
            <div className="gallery-dots only-mobile">
              {items.map((_, i) => <button key={i} className={i === active ? 'active' : ''} onClick={() => setActive(i)} aria-label={`Item ${i + 1}`} />)}
            </div>
          </>
        )}
      </div>
      {/* preload the other images so switching is instant */}
      <div hidden>{images.map((img, i) => i !== active && <img key={img.public_id} src={sized(img.url, 1200)} alt="" />)}</div>
    </div>
  );
}


export default function ProductDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addItem } = useCart();
  const wishlist = useWishlist();
  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState(null);
  const [error, setError] = useState('');
  const [size, setSize] = useState('');
  const [qty, setQty] = useState(1);
  const [sizeError, setSizeError] = useState(false);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    setProduct(null);
    setRelated(null);
    setError('');
    setSize('');
    setQty(1);
    api
      .get(`/products/${slug}`)
      .then((r) => {
        const p = r.data;
        setProduct(p);
        // auto-select when only one size is purchasable (e.g. Free Size)
        const avail = p.sizes.filter((s) => s.stock > 0);
        if (avail.length === 1) setSize(avail[0].size);
        return api.get('/products', { params: { category: p.category, exclude: p._id, sort: 'popular', limit: 8 } });
      })
      .then((r) => setRelated(r.data.products))
      .catch(() => setError('not-found'));
  }, [slug]);

  useSeo(product ? {
    title: product.seo?.title || `${product.name} — ${product.category} ${product.subCategory || ''} | Karigari`.replace(/\s+\|/, ' |'),
    keywords: product.seo?.keywords || undefined,
    description: product.seo?.description || `${product.name} in ${product.color || 'multiple colours'}${product.fabric ? `, ${product.fabric.toLowerCase()}` : ''} — ₹${product.price.toLocaleString('en-IN')}. Ready to wear or made to your measurements. Doorstep tailoring in Jaipur.`,
    path: `/product/${product.slug}`,
    image: product.images[0]?.url,
    type: 'product',
    jsonLd: [productLd(product), breadcrumbLd([{ label: 'Home', to: '/' }, { label: product.category, to: `/shop?category=${product.category}` }, { label: product.name, to: `/product/${product.slug}` }])],
  } : {}, [product?._id]);

  if (error) {
    return (
      <div className="container">
        <EmptyState icon="search" title="We couldn't find that piece" text="It may have sold out or moved." action={<Link to="/shop" className="btn btn-primary">Browse the collection</Link>} />
      </div>
    );
  }
  if (!product) return <Loader />;

  const p = product;
  const selected = p.sizes.find((s) => s.size === size);
  const { badges, off } = productBadges(p);
  const soldOut = p.totalStock === 0;
  const saved = wishlist.has(p._id);

  const add = (buyNow) => {
    if (!selected) {
      setSizeError(true);
      toast.error('Please select a size');
      return;
    }
    addItem(
      { product: p._id, slug: p.slug, name: p.name, image: p.images[0]?.url, price: p.price, size, qty, maxStock: selected.stock },
      { open: !buyNow }
    );
    if (buyNow) navigate('/checkout');
  };

  return (
    <div className="pdp">
      <div className="container">
        <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: p.category, to: `/shop?category=${p.category}` }, { label: p.name }]} />

        <div className="pdp-grid">
          <Gallery images={p.images} videos={p.videos} name={p.name} />

          <div className="pdp-info">
            <div className="pdp-top">
              <span className="eyebrow">{p.subCategory || p.category}</span>
              <button className={`icon-btn wish-btn ${saved ? 'on' : ''}`} onClick={() => { wishlist.toggle(p); toast.success(saved ? 'Removed from wishlist' : 'Saved to wishlist'); }} aria-label="Toggle wishlist">
                <Icon name="heart" fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>
            <h1>{p.name}</h1>

            <div className="pdp-price">
              <span className="now">{inr(p.price)}</span>
              {off > 0 && <><s>{inr(p.mrp)}</s><span className="badge badge-sale">Save {off}%</span></>}
            </div>
            <p className="muted small">Inclusive of all taxes{p.color ? ` · Colour: ${p.color}` : ''}</p>
            {badges.some((b) => b.tone === 'warn') && <p className="stock-alert"><Icon name="clock" size={16} /> Selling fast — only {p.totalStock} left</p>}

            <div className={`size-block ${sizeError ? 'shake' : ''}`}>
              <div className="size-head">
                <span>Size{size && <>: <strong>{size}</strong></>}</span>
                <button className="link-btn small" onClick={() => setGuide(true)}><Icon name="ruler" size={16} /> Size guide</button>
              </div>
              <div className="size-options">
                {p.sizes.map((s) => (
                  <button
                    key={s.size}
                    disabled={s.stock === 0}
                    className={`size-opt ${size === s.size ? 'active' : ''}`}
                    onClick={() => { setSize(s.size); setQty(1); setSizeError(false); }}
                  >
                    {s.size}
                    {s.stock > 0 && s.stock <= 3 && <span className="size-low">{s.stock} left</span>}
                  </button>
                ))}
              </div>
              {sizeError && <p className="field-error">Select a size to continue</p>}
              {p.sizes.some((s) => s.size === 'Custom') && <p className="muted small">“Custom” is stitched to your measurements — we'll call you after ordering.</p>}
            </div>

            <div className="buy-row">
              <QtyStepper value={qty} max={selected?.stock || 1} onChange={setQty} />
              <button className="btn btn-primary btn-lg grow" disabled={soldOut} onClick={() => add(false)}>
                <Icon name="bag" size={18} /> {soldOut ? 'Sold out' : 'Add to bag'}
              </button>
            </div>
            {!soldOut && <button className="btn btn-outline btn-block btn-lg" onClick={() => add(true)}>Buy it now</button>}
            {soldOut && (
              <Link to="/bespoke#book" className="btn btn-outline btn-block btn-lg">Request it made-to-order</Link>
            )}

            <div className="delivery-card">
              <div><Icon name="truck" /><span><strong>Estimated delivery</strong><span className="muted small">{fmtDate(addDays(5))} – {fmtDate(addDays(8))}</span></span></div>
              <div><Icon name="cash" /><span><strong>Cash on delivery</strong><span className="muted small">Pay when it arrives</span></span></div>
              <div><Icon name="shield" /><span><strong>{p.price >= FREE_SHIPPING_ABOVE ? 'Ships free' : 'Free shipping'}</strong><span className="muted small">{p.price >= FREE_SHIPPING_ABOVE ? 'This piece qualifies' : `On orders over ${inr(FREE_SHIPPING_ABOVE)}`}</span></span></div>
            </div>

            <div className="accordions">
              <Accordion title="Description" defaultOpen>
                <p className="pre">{p.description || 'Handcrafted at the Karigari studio.'}</p>
              </Accordion>
              <Accordion title="Fabric & care">
                <dl className="specs">
                  {p.fabric && <><dt>Fabric</dt><dd>{p.fabric}</dd></>}
                  {p.color && <><dt>Colour</dt><dd>{p.color}</dd></>}
                  <dt>Care</dt><dd>Dry clean recommended. Store folded in a muslin cloth, away from direct sunlight.</dd>
                </dl>
              </Accordion>
              <Accordion title="Shipping & cancellation">
                <p>Free shipping on orders above {inr(FREE_SHIPPING_ABOVE)}; otherwise a flat ₹99. Cash on delivery available. You can cancel from your account any time before the order is processed.</p>
              </Accordion>
              <Accordion title="Need alterations?">
                <p>Every Karigari piece can be tailored. <Link to="/bespoke#book" className="link-u">Book a fitting</Link> or call <a className="link-u" href="tel:+919309392660">+91 93093 92660</a>.</p>
              </Accordion>
            </div>
          </div>
        </div>

        <ProductReviews product={p} />

        {related?.length > 0 && (
          <section className="section">
            <SectionHead eyebrow="Complete the look" title="You may also like" />
            <ProductRail products={related} />
          </section>
        )}
      </div>

      {/* Sticky mobile add-to-bag */}
      {!soldOut && (
        <div className="sticky-buy only-mobile">
          <span><strong>{inr(p.price)}</strong><span className="muted small">{size ? `Size ${size}` : 'Select size'}</span></span>
          <button className="btn btn-primary" onClick={() => (size ? add(false) : document.querySelector('.size-block')?.scrollIntoView({ behavior: 'smooth', block: 'center' }) || setSizeError(true))}>
            Add to bag
          </button>
        </div>
      )}

      <Modal open={guide} onClose={() => setGuide(false)} title="Size guide (inches)">
        <table className="size-table">
          <thead><tr><th>Size</th><th>Chest / Bust</th><th>Waist</th><th>Hip</th></tr></thead>
          <tbody>{SIZE_CHART.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
        <p className="muted small mt">Between sizes? Choose the larger one, or pick “Custom” / book a fitting for a perfect made-to-measure fit.</p>
      </Modal>
    </div>
  );
}
