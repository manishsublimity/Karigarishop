import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import AuthShell from '../components/AuthShell';
import Icon from '../components/Icon';
import { MEDIA } from '../lib/media';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

export default function Login() {
  useSeo(PAGE_META['/login']);
  const { user, login } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const redirect = params.get('redirect') || '/';

  if (user) return <Navigate to={['admin', 'tailor', 'designer'].includes(user.role) && redirect === '/' ? '/admin' : redirect} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const { email, password } = Object.fromEntries(new FormData(e.target));
    setBusy(true);
    try {
      const u = await login(email, password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}`);
      navigate(['admin', 'tailor', 'designer'].includes(u.role) && redirect === '/' ? '/admin' : redirect, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell image={MEDIA.authMen} title="Welcome back" subtitle="Sign in to track orders and check out faster.">
      <form className="stack" onSubmit={submit}>
        <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="field">Password
          <span className="input-affix">
            <input name="password" type={show ? 'text' : 'password'} required autoComplete="current-password" />
            <button type="button" className="icon-btn sm" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}><Icon name="eye" size={18} /></button>
          </span>
        </label>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">
        New to Karigari? <Link to={`/register?redirect=${encodeURIComponent(redirect)}`}>Create an account</Link>
      </p>
    </AuthShell>
  );
}
