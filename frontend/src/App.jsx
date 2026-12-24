import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom';
import api from './api/client';
import { useAutoReveal } from './lib/motion';
import { useSmoothScroll } from './lib/smooth';
import Header from './components/Header';
import Footer from './components/Footer';
import StaffBar from './components/StaffBar';
import CartDrawer from './components/CartDrawer';
import Preloader from './components/Preloader';
import { WhatsAppFab, BottomNav, Cursor } from './components/AppChrome';
import { ScrollToTop } from './components/ui';
import { RequireAuth, RequireAdmin, RequireStaff } from './components/Guards';
import { useAuth } from './context/AuthContext';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetail from './pages/ProductDetail';
import NotFound from './pages/NotFound';
import Loader from './components/Loader';
import { useSite } from './context/SiteContext';
import { useSiteLd } from './lib/seo';
import { useContent } from './lib/content';

// Home, Shop and Product load at once; every other page is fetched when it's opened, so the first visit is lighter.
const Cart = lazy(() => import('./pages/Cart'));
const Checkout = lazy(() => import('./pages/Checkout'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Account = lazy(() => import('./pages/Account'));
const OrderDetail = lazy(() => import('./pages/OrderDetail'));
const Wishlist = lazy(() => import('./pages/Wishlist'));
const BookTailor = lazy(() => import('./pages/BookTailor'));
const Consult = lazy(() => import('./pages/Consult'));
const Track = lazy(() => import('./pages/Track'));
const TestimonialsPage = lazy(() => import('./pages/TestimonialsPage'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Faq = lazy(() => import('./pages/Faq'));
const ShippingPolicy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.ShippingPolicy })));
const ReturnPolicy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.ReturnPolicy })));
const CancellationPolicy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.CancellationPolicy })));
const PrivacyPolicy = lazy(() => import('./pages/Policies').then((m) => ({ default: m.PrivacyPolicy })));
const Terms = lazy(() => import('./pages/Policies').then((m) => ({ default: m.Terms })));

// Admin is code-split so shoppers never download the dashboard/chart bundle.
const AdminLayout = lazy(() => import('./admin/AdminLayout'));
const Dashboard = lazy(() => import('./admin/Dashboard'));
const AdminProducts = lazy(() => import('./admin/Products'));
const ProductForm = lazy(() => import('./admin/ProductForm'));
const Stock = lazy(() => import('./admin/Stock'));
const AdminOrders = lazy(() => import('./admin/Orders'));
const Customers = lazy(() => import('./admin/Customers'));
const Appointments = lazy(() => import('./admin/Appointments'));
const Messages = lazy(() => import('./admin/Messages'));
const Bookings = lazy(() => import('./admin/Bookings'));
const Consultations = lazy(() => import('./admin/Consultations'));
const Team = lazy(() => import('./admin/Team'));
const ServiceAreas = lazy(() => import('./admin/ServiceAreas'));
const AdminTestimonials = lazy(() => import('./admin/Testimonials'));
const MyWork = lazy(() => import('./admin/MyWork'));
const AdminReels = lazy(() => import('./admin/Reels'));
const Categories = lazy(() => import('./admin/Categories'));
const Colours = lazy(() => import('./admin/Options').then((m) => ({ default: m.Colours })));
const Fabrics = lazy(() => import('./admin/Options').then((m) => ({ default: m.Fabrics })));
const Logs = lazy(() => import('./admin/Logs'));
const SeoOverview = lazy(() => import('./admin/SeoOverview'));
const Appearance = lazy(() => import('./admin/Appearance'));
const MediaLibrary = lazy(() => import('./admin/MediaLibrary'));
const Redirects = lazy(() => import('./admin/Redirects'));
const Reviews = lazy(() => import('./admin/Reviews'));
const PagesList = lazy(() => import('./admin/Pages').then((m) => ({ default: m.PagesList })));
const PageEdit = lazy(() => import('./admin/Pages').then((m) => ({ default: m.PageEdit })));
const Navigation = lazy(() => import('./admin/Pages').then((m) => ({ default: m.Navigation })));
const BrandSettings = lazy(() => import('./admin/Settings').then((m) => ({ default: m.BrandSettings })));
const SeoSettings = lazy(() => import('./admin/Settings').then((m) => ({ default: m.SeoSettings })));

/** SEO → Redirects: old addresses jump to their new page. */
let redirectsCache = null;
function useRedirects() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    redirectsCache ||= api.get('/redirects').then((r) => r.data).catch(() => []);
    redirectsCache.then((list) => {
      const here = pathname.replace(/\/+$/, '') || '/';
      const hit = list.find((r) => r.from === here || r.from === here + search);
      if (!hit) return;
      api.post('/redirects/hit', { from: hit.from }).catch(() => {});
      if (/^https?:\/\//.test(hit.to)) window.location.replace(hit.to);
      else navigate(hit.to, { replace: true });
    });
  }, [pathname, search, navigate]);
}

function StoreLayout() {
  const { pathname } = useLocation();
  useRedirects();
  useAutoReveal('#root');
  useSmoothScroll();
  const { socials } = useContent('footer').c;
  useSiteLd(useSite(), Array.isArray(socials) ? socials.map((x) => x.url) : Object.values(socials || {}));
  return (
    <>
      <Preloader />
      <Cursor />
      <Header />
      <main className="store-main">
        {/* keyed wrapper replays the page-enter animation on every route change */}
        <div key={pathname} className="page-enter">
          <Suspense fallback={<Loader full />}><Outlet /></Suspense>
        </div>
      </main>
      <Footer />
      <CartDrawer />
      <WhatsAppFab />
      <StaffBar />
      <BottomNav />
    </>
  );
}

/** /admin landing: the owner sees the dashboard, staff see their own work. */
function AdminHome() {
  const { user } = useAuth();
  return ['admin', 'manager'].includes(user?.role) ? <Dashboard /> : <Navigate to="/admin/my-work" replace />;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<StoreLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/book" element={<BookTailor />} />
          <Route path="/consult" element={<Consult />} />
          <Route path="/track" element={<Track />} />
          <Route path="/testimonials" element={<TestimonialsPage />} />
          <Route path="/bespoke" element={<Navigate to="/book" replace />} />
          <Route path="/shop" element={<Shop />} />
          <Route path="/product/:slug" element={<ProductDetail />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/wishlist" element={<Wishlist />} />
          <Route path="/about" element={<About />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/faq" element={<Faq />} />
          <Route path="/shipping-policy" element={<ShippingPolicy />} />
          <Route path="/return-policy" element={<ReturnPolicy />} />
          <Route path="/cancellation-policy" element={<CancellationPolicy />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<RequireAuth />}>
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/account" element={<Account />} />
            <Route path="/orders" element={<Navigate to="/account" replace />} />
            <Route path="/orders/:id" element={<OrderDetail />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin" element={<Suspense fallback={<Loader full />}><RequireStaff /></Suspense>}>
          <Route element={<AdminLayout />}>
            <Route index element={<AdminHome />} />
            {/* staff (tailor / designer) + admin */}
            <Route path="my-work" element={<MyWork />} />
            {/* admin only */}
            <Route element={<RequireAdmin />}>
              <Route path="bookings" element={<Bookings />} />
              <Route path="consultations" element={<Consultations />} />
              <Route path="team" element={<Team />} />
              <Route path="service-areas" element={<ServiceAreas />} />
              <Route path="testimonials" element={<AdminTestimonials />} />
              <Route path="reels" element={<AdminReels />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="products/new" element={<ProductForm />} />
              <Route path="products/:id/edit" element={<ProductForm />} />
              <Route path="stock" element={<Stock />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="customers" element={<Customers />} />
              <Route path="appointments" element={<Appointments />} />
              <Route path="messages" element={<Messages />} />
              <Route path="categories" element={<Categories />} />
              <Route path="options" element={<Navigate to="/admin/colours" replace />} />
              <Route path="colours" element={<Colours />} />
              <Route path="fabrics" element={<Fabrics />} />
              <Route path="logs" element={<Logs />} />
              <Route path="seo-overview" element={<SeoOverview />} />
              <Route path="appearance" element={<Appearance />} />
              <Route path="media" element={<MediaLibrary />} />
              <Route path="redirects" element={<Redirects />} />
              <Route path="reviews" element={<Reviews />} />
              <Route path="pages" element={<PagesList />} />
              <Route path="pages/:key" element={<PageEdit />} />
              <Route path="navigation" element={<Navigate to="/admin/navigation/header" replace />} />
              <Route path="navigation/:part" element={<Navigation />} />
              <Route path="settings/brand" element={<BrandSettings />} />
              <Route path="settings/seo" element={<SeoSettings />} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </>
  );
}
