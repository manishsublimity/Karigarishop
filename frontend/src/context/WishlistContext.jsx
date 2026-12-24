import { createContext, useContext, useEffect, useState } from 'react';

const WishlistContext = createContext(null);
const KEY = 'karigari_wishlist';

export function WishlistProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) || [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  const has = (id) => items.some((p) => p._id === id);
  // Store a light snapshot so the wishlist page renders without extra requests.
  const toggle = (p) =>
    setItems((prev) =>
      prev.some((x) => x._id === p._id)
        ? prev.filter((x) => x._id !== p._id)
        : [{ _id: p._id, slug: p.slug, name: p.name, price: p.price, mrp: p.mrp, images: p.images.slice(0, 2), sizes: p.sizes, subCategory: p.subCategory, createdAt: p.createdAt, lowStockThreshold: p.lowStockThreshold, totalStock: p.totalStock }, ...prev]
    );

  return <WishlistContext.Provider value={{ items, has, toggle, count: items.length }}>{children}</WishlistContext.Provider>;
}

export const useWishlist = () => useContext(WishlistContext);
