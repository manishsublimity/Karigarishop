import { useSite } from '../context/SiteContext';

// Karigari monogram: a "K" inside a ring, crossed by a needle with its eye — tailoring in one mark.
export function LogoMark({ size = 38, className = '', draw = false }) {
  return (
    <svg className={`logo-mark ${draw ? 'draw' : ''} ${className}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle className="lm-ring" cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <text x="22.5" y="31.5" textAnchor="middle" fontFamily="'DM Serif Display', Georgia, serif" fontSize="23" fill="currentColor">K</text>
      <path className="lm-needle" d="M38.5 9.5 L27 21" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none" />
      <ellipse className="lm-eye" cx="37.2" cy="10.8" rx="1.1" ry="2.1" transform="rotate(45 37.2 10.8)" fill="none" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

/**
 * The store's logo + name as set in Admin → Settings → Logo & brand.
 * Falls back to the built-in monogram when no logo has been uploaded.
 */
export function BrandMark({ size = 36, logo, height }) {
  const { brand: b0 = {} } = useSite();
  // a header / footer can use its own logo (Admin → Header & footer); otherwise the main one
  const brand = logo ? { ...b0, logo: { url: logo }, logoHeight: height || b0.logoHeight } : b0;
  const name = brand.name || 'Karigari';
  const h = brand.logo?.url ? Math.round((brand.logoHeight || 36) * (size / 36)) : size;
  return (
    <>
      {brand.logo?.url ? <img className="brand-logo" src={brand.logo.url} alt={brand.showName === false ? name : ''} style={{ height: h, width: 'auto', maxWidth: 200, objectFit: 'contain' }} /> : <LogoMark size={size} />}
      {brand.showName !== false && <span className="brand-word">{name}</span>}
    </>
  );
}

export default function Logo({ size = 36, sub }) {
  const { brand = {} } = useSite();
  return (
    <span className="brand">
      {brand.logo?.url ? <img className="brand-logo" src={brand.logo.url} alt="" style={{ height: size, width: 'auto', objectFit: 'contain' }} /> : <LogoMark size={size} />}
      <span className="brand-word">
        {brand.name || 'Karigari'}{sub && <small>{sub}</small>}
      </span>
    </span>
  );
}
