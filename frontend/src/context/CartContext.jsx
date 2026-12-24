import { createContext, useContext, useEffect, useState } from 'react';

const CartContext = createContext(null);
const KEY = 'karigari_cart';

const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || [];
  } catch {
    return [];
  }
};

export const FREE_SHIPPING_ABOVE = 2999;
export const SHIPPING_FEE = 99;

export function CartProvider({ children }) {
  const [items, setItems] = useState(load);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items));
  }, [items]);

  // item: { product, slug, name, image, price, size, qty, maxStock }
  const addItem = (item, { open = true } = {}) => {
    setItems((prev) => {
      const i = prev.findIndex((p) => p.product === item.product && p.size === item.size);
      if (i === -1) return [{ ...item, qty: Math.min(item.qty, item.maxStock) }, ...prev];
      const next = [...prev];
      next[i] = { ...next[i], qty: Math.min(next[i].qty + item.qty, item.maxStock), maxStock: item.maxStock, price: item.price };
      return next;
    });
    if (open) setDrawerOpen(true);
  };

  const updateQty = (product, size, qty) =>
    setItems((prev) => prev.map((p) => (p.product === product && p.size === size ? { ...p, qty: Math.max(1, Math.min(qty, p.maxStock)) } : p)));

  const removeItem = (product, size) => setItems((prev) => prev.filter((p) => !(p.product === product && p.size === size)));
  const clear = () => setItems([]);

  const count = items.reduce((s, i) => s + i.qty, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.price, 0);
  const shipping = subtotal === 0 || subtotal >= FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
  const toFreeShipping = Math.max(0, FREE_SHIPPING_ABOVE - subtotal);

  return (
    <CartContext.Provider
      value={{
        items, addItem, updateQty, removeItem, clear, count, subtotal, shipping, total: subtotal + shipping, toFreeShipping,
        drawerOpen, openDrawer: () => setDrawerOpen(true), closeDrawer: () => setDrawerOpen(false),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
