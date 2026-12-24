import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { errMsg } from '../api/client';
import AuthShell from '../components/AuthShell';
import { MEDIA } from '../lib/media';
import { useSeo } from '../lib/seo';
import { PAGE_META } from '../lib/seoData';

export default function Register() {
  useSeo(PAGE_META['/register']);
  const { user, register } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const redirect = params.get('redirect') || '/';

  if (user) return <Navigate to={redirect} replace />;

  const submit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    if (data.phone && !/^\d{10}$/.test(data.phone)) return toast.error('Enter a valid 10-digit mobile number');
    setBusy(true);
    try {
      const u = await register({ name: data.name, email: data.email, phone: data.phone, password: data.password });
      toast.success(`Welcome to Karigari, ${u.name.split(' ')[0]}!`);
      navigate(redirect, { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell image={MEDIA.authWomen} title="Create your account" subtitle="It takes less than a minute.">
      <form className="stack" onSubmit={submit}>
        <label className="field">Full name<input name="name" required autoComplete="name" /></label>
        <label className="field">Email<input name="email" type="email" required autoComplete="email" /></label>
        <label className="field"><span className="field-label">Mobile <span className="muted">(optional)</span></span><input name="phone" inputMode="numeric" maxLength={10} autoComplete="tel-national" /></label>
        <label className="field">Password<input name="password" type="password" minLength={8} required autoComplete="new-password" placeholder="At least 8 characters" /></label>
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to={`/login?redirect=${encodeURIComponent(redirect)}`}>Sign in</Link>
      </p>
    </AuthShell>
  );
}
