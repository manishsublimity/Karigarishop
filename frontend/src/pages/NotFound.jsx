import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <div className="container">
      <EmptyState icon="search" title="This page slipped off the rack" text="The page you're looking for doesn't exist." action={<Link to="/" className="btn btn-primary">Back to home</Link>} />
    </div>
  );
}
