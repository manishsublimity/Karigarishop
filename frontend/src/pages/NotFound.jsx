import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';
import { useSeo } from '../lib/seo';
import { NOT_FOUND_META } from '../lib/seoData';

export default function NotFound() {
  useSeo(NOT_FOUND_META);
  return (
    <div className="container">
      <EmptyState h="h1" icon="search" title="This page slipped off the rack" text="The page you're looking for doesn't exist." action={<Link to="/" className="btn btn-primary">Back to home</Link>} />
    </div>
  );
}
