import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Loader from './Loader';

export const STAFF_ROLES = ['admin', 'manager', 'designer', 'tailor', 'measurer', 'delivery'];
export const ADMIN_ROLES = ['admin', 'manager'];

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Loader />;
  if (!user) return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  return <Outlet />;
}

/** The /admin area: the owner and staff (tailors, designers). */
export function RequireStaff() {
  const { user, loading } = useAuth();
  if (loading) return <Loader full />;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (!user.role || user.role === 'user') return <Navigate to="/" replace />; // any team role, incl. custom ones
  return <Outlet />;
}

/** Pages for the owner and managers; other staff are sent to their own task panel. */
export function RequireAdmin() {
  const { user, loading } = useAuth();
  if (loading) return <Loader full />;
  if (!user) return <Navigate to="/login?redirect=/admin" replace />;
  if (!ADMIN_ROLES.includes(user.role)) return <Navigate to={user.role !== 'user' ? '/admin/my-work' : '/'} replace />;
  return <Outlet />;
}
