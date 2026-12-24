import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';

// Store settings managed in Admin → Service areas (city, pincodes, WhatsApp, time slots).
const FALLBACK = {
  city: 'Jaipur',
  areas: [],
  whatsapp: '919309392660',
  phone: '+91 93093 92660',
  email: 'karigarishop@gmail.com',
  timeSlots: [],
  minLeadDays: 0,
  brand: { name: 'Karigari', showName: true },
  seo: {},
};

const SiteContext = createContext(FALLBACK);

export function SiteProvider({ children }) {
  const [site, setSite] = useState(FALLBACK);
  useEffect(() => {
    api.get('/site').then((r) => setSite({ ...FALLBACK, ...r.data, loaded: true })).catch(() => {});
  }, []);
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

/** wa.me link with a prefilled message. */
export const whatsappLink = (number, text = 'Hi Karigari! I would like to book a tailor.') =>
  `https://wa.me/${String(number).replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
