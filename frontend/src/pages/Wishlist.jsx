import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import ProductCard from '../components/ProductCard';
import { EmptyState } from '../components/ui';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

export default function Wishlist() {
  useSeo(PAGE_META['/wishlist']);
  const { items, count } = useWishlist();

  return (
    <div className="container page">
      <h1 className="page-title">Wishlist <span className="muted">({count})</span></h1>
      {!count ? (
        <EmptyState icon="heart" title="Nothing saved yet" text="Tap the heart on any piece to save it for later." action={<Link to="/shop" className="btn btn-primary">Discover pieces</Link>} />
      ) : (
        <div className="pgrid">
          {items.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}
