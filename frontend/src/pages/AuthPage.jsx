import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Leaf, ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../api/client';

export default function AuthPage() {
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/account';

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ fullName: '', email: '', password: '', phone: '', referralCode: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(form.email, form.password)
          : await register(form);
      showToast(`Welcome back, ${user.fullName}!`);
      navigate(user.role === 'ROLE_ADMIN' ? '/admin' : redirectTo, { replace: true });
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (email, password) => {
    setMode('login');
    setForm((prev) => ({ ...prev, email, password }));
  };

  return (
    <div className="container" style={{ padding: '56px 24px', maxWidth: 500 }}>
      <div className="card" style={{ padding: 34 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div style={{ width: 46, height: 46, borderRadius: '50%', background: 'var(--sage)', color: 'var(--forest)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}>
            <Leaf size={22} />
          </div>
          <h1 style={{ fontSize: '1.9rem' }}>{mode === 'login' ? 'Sign In to MyPlantHouse' : 'Create Your Account'}</h1>
          <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginTop: 6 }}>
            Sync your botanical wishlist, earn LeafPoints, and track live-plant crates.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 22, background: 'var(--cream)', padding: 4, borderRadius: 999 }}>
          <button
            type="button"
            onClick={() => setMode('login')}
            className={mode === 'login' ? 'btn btn-primary btn-sm' : 'btn btn-sm'}
            style={{ background: mode === 'login' ? undefined : 'transparent', color: mode === 'login' ? undefined : 'var(--ink)' }}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setMode('register')}
            className={mode === 'register' ? 'btn btn-primary btn-sm' : 'btn btn-sm'}
            style={{ background: mode === 'register' ? undefined : 'transparent', color: mode === 'register' ? undefined : 'var(--ink)' }}
          >
            Create Account
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {mode === 'register' && (
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Full Name</label>
              <input className="input" required minLength={2} placeholder="Aria Deshmukh" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
            </div>
          )}

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Email Address</label>
            <input type="email" className="input" required placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Password</label>
            <input type="password" className="input" required minLength={8} placeholder="Minimum 8 characters" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          </div>

          {mode === 'register' && (
            <>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Phone (Optional)</label>
                <input className="input" placeholder="+91 9876543210" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Referral Code (Optional · +100 Bonus LeafPoints)</label>
                <input className="input" placeholder="e.g. LEAF-ARIA..." value={form.referralCode} onChange={(e) => setForm({ ...form, referralCode: e.target.value.toUpperCase() })} />
              </div>
            </>
          )}

          <button type="submit" className="btn btn-primary" style={{ marginTop: 6 }} disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: 22, paddingTop: 18, borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)', marginBottom: 8 }}>Quick Demo Accounts</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fillDemo('aria@verdantleaf.com', 'PlantLover@123')}>
              Fill Customer Demo
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => fillDemo('admin@verdantleaf.com', 'Admin@1234')}>
              Fill Admin Demo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
