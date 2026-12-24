import { useRef } from 'react';
import ProductCard, { ProductCardSkeleton } from './ProductCard';
import Icon from './Icon';

// Horizontally scrolling product row with snap + arrow controls.
export default function ProductRail({ products }) {
  const ref = useRef();
  const scroll = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <div className="rail-wrap">
      <button className="rail-arrow left" onClick={() => scroll(-1)} aria-label="Scroll left"><Icon name="arrowLeft" size={18} /></button>
      <div className="rail" ref={ref}>
        {products
          ? products.map((p) => <div className="rail-item" key={p._id}><ProductCard product={p} /></div>)
          : Array.from({ length: 4 }, (_, i) => <div className="rail-item" key={i}><ProductCardSkeleton /></div>)}
      </div>
      <button className="rail-arrow right" onClick={() => scroll(1)} aria-label="Scroll right"><Icon name="arrowRight" size={18} /></button>
    </div>
  );
}
