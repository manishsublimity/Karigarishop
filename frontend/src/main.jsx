import React, { useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, useLocation } from 'react-router-dom';
import toast, { Toaster, ToastBar, useToasterStore } from 'react-hot-toast';

// the same message never stacks — it replaces the one already showing
for (const kind of ['success', 'error']) {
  const orig = toast[kind];
  toast[kind] = (msg, opts) => orig(msg, { id: typeof msg === 'string' ? `${kind}:${msg}` : undefined, ...opts });
}

/** Each toast gets a × to close it. */
const withClose = (t) => (
  <ToastBar toast={t}>
    {({ icon, message }) => (
      <>
        {icon}{message}
        {t.type !== 'loading' && <button type="button" className="toast-x" onClick={() => toast.dismiss(t.id)} aria-label="Close">×</button>}
      </>
    )}
  </ToastBar>
);
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { WishlistProvider } from './context/WishlistContext.jsx';
import { SiteProvider } from './context/SiteContext.jsx';
import './index.css';

/** Shop: small pill at the bottom. Admin: cards that slide in at the top-right corner. */
function AppToaster() {
  const admin = useLocation().pathname.startsWith('/admin');
  // at most 2 on screen — older ones slide away
  const { toasts } = useToasterStore();
  useEffect(() => { toasts.filter((t) => t.visible).slice(2).forEach((t) => toast.dismiss(t.id)); }, [toasts]);
  if (admin) {
    return (
      <Toaster
        position="top-right"
        containerStyle={{ top: 72, right: 18 }}
        toastOptions={{
          duration: 3500,
          className: 'adm-toast',
          style: { borderRadius: 12, background: '#16161a', color: '#fff', fontFamily: 'DM Sans, sans-serif', fontSize: 13.5, padding: '10px 14px', maxWidth: 380, boxShadow: '0 18px 40px -18px rgba(0,0,0,.5)' },
          success: { iconTheme: { primary: '#4ccf9c', secondary: '#16161a' } },
          error: { iconTheme: { primary: '#ff8a80', secondary: '#16161a' }, duration: 5000 },
        }}
      >{withClose}</Toaster>
    );
  }
  return (
    <Toaster
      position="bottom-center"
      containerStyle={{ bottom: 'calc(var(--tabbar-h, 0px) + 16px)' }}
      toastOptions={{
        style: { borderRadius: 999, background: '#0b0b0b', color: '#fff', fontFamily: 'DM Sans, sans-serif', fontSize: 14, padding: '10px 18px' },
        success: { iconTheme: { primary: '#ffffff', secondary: '#0b0b0b' } },
      }}
    >{withClose}</Toaster>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <App />
              <AppToaster />
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </SiteProvider>
    </BrowserRouter>
  </React.StrictMode>
);
