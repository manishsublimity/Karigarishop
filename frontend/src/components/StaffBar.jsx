import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PAGES } from '../lib/cms';
import Icon from './Icon';

/** Only for the team: a small floating bar on the website to jump back into the admin. */
export default function StaffBar() {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user || !user.role || user.role === 'user') return null;
  const page = Object.entries(PAGES).find(([, p]) => p.path === pathname);
  const product = pathname.match(/^\/product\/([^/]+)/);
  const edit = page ? `/admin/pages/${page[0]}` : product ? '/admin/products' : null;
  return (
    <div className="staff-bar" role="region" aria-label="Admin shortcuts">
      <Link to="/admin"><Icon name="arrowLeft" size={14} /> Admin</Link>
      {edit && <Link to={edit}><Icon name="edit" size={13} /> Edit this page</Link>}
    </div>
  );
}
