import PolicyLayout from '../components/PolicyLayout';
import Rich from '../components/Rich';
import { useContent } from '../lib/content';
import { useSeo, breadcrumbLd } from '../lib/seo';
import { plain } from '../components/Rich';

// Every policy page is edited in Admin → Website → Pages (defaults live in lib/cms.js).
function Policy({ contentKey }) {
  const { c } = useContent(contentKey);
  useSeo({
    title: `${c.title} — Karigari`,
    description: plain(c.intro || c.sections?.[0]?.body || '').slice(0, 160),
    path: `/${contentKey}`,
    jsonLd: [breadcrumbLd([{ label: 'Home', to: '/' }, { label: c.title, to: `/${contentKey}` }])],
  }, [c.title, c.intro]);
  const sections = (c.sections || []).filter((s) => s.title).map((s) => ({ title: s.title, body: <Rich text={s.body} /> }));
  return <PolicyLayout title={c.title} intro={c.intro} updatedText={c.updated} sections={sections} />;
}

export const ShippingPolicy = () => <Policy contentKey="shipping-policy" />;
export const ReturnPolicy = () => <Policy contentKey="return-policy" />;
export const CancellationPolicy = () => <Policy contentKey="cancellation-policy" />;
export const PrivacyPolicy = () => <Policy contentKey="privacy-policy" />;
export const Terms = () => <Policy contentKey="terms" />;
