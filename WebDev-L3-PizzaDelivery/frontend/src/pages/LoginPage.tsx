import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../store/AuthContext';

type AuthMode = 'login' | 'register' | 'forgot' | 'reset';

export function LoginPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/';

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [resetToken, setResetToken] = useState('');
  const [demoTokenNotice, setDemoTokenNotice] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    try {
      if (mode === 'login') {
        const user = await login(email, password);
        navigate(user.role === 'admin' && redirectTo === '/' ? '/admin' : redirectTo, { replace: true });
      } else if (mode === 'register') {
        await register({ email, name, phone: phone || undefined, password });
        navigate(redirectTo, { replace: true });
      } else if (mode === 'forgot') {
        const res = await apiRequest<{ message: string; demo_reset_token: string | null }>('/auth/forgot-password', {
          method: 'POST',
          body: JSON.stringify({ email }),
        });
        setSuccess(res.message);
        if (res.demo_reset_token) {
          setDemoTokenNotice(res.demo_reset_token);
          setResetToken(res.demo_reset_token);
        }
        setMode('reset');
      } else if (mode === 'reset') {
        const res = await apiRequest<{ message: string }>('/auth/reset-password', {
          method: 'POST',
          body: JSON.stringify({ token: resetToken, new_password: password }),
        });
        setSuccess(res.message);
        setPassword('');
        setMode('login');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container" style={{ paddingBlock: '2.5rem 4rem' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))',
          gap: '2rem',
          alignItems: 'stretch',
          maxInlineSize: '960px',
          marginInline: 'auto',
        }}
      >
        {/* Editorial Left Panel */}
        <div
          className="surface-card"
          style={{
            background: '#242424',
            color: '#FFFDF8',
            padding: 'clamp(1.75rem, 3vw, 2.5rem)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            gap: '1.5rem',
          }}
        >
          <div>
            <span className="badge badge-saffron">ZAAP PIZZA Account</span>
            <h1 style={{ color: '#FFFFFF', fontSize: 'clamp(1.65rem, 1.3rem + 1vw, 2.2rem)', marginTop: '0.75rem' }}>
              Hot ovens, live kitchen tracking, saved Indian addresses.
            </h1>
            <p style={{ color: '#C8C1B8', marginTop: '0.75rem', lineHeight: 1.6, fontSize: '0.95rem' }}>
              Your session is protected using HTTP-only cookies, bcrypt password hashing, and CSRF tokens — zero credentials stored in localStorage.
            </p>
          </div>

          <div
            style={{
              padding: '1rem',
              borderRadius: 'var(--radius-md)',
              background: 'rgba(255, 253, 248, 0.08)',
              border: '1px solid rgba(255, 253, 248, 0.14)',
              fontSize: '0.86rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', color: 'var(--color-saffron)', fontWeight: 700, marginBottom: '0.35rem' }}>
              <ShieldCheck size={16} /> Quick Demo Customer Login
            </div>
            <p style={{ color: '#D6CFC7', marginBottom: '0.75rem' }}>
              Want to explore checkout & tracking immediately? Fill the seeded demo customer credentials below.
            </p>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => {
                setMode('login');
                setEmail('demo@customer.com');
                setPassword('Customer@123');
                setError('');
              }}
            >
              Use Demo Customer (demo@customer.com)
            </button>
          </div>
        </div>

        {/* Auth Form Card */}
        <div className="surface-card" style={{ padding: 'clamp(1.5rem, 3vw, 2.25rem)' }}>
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.35rem', background: 'var(--color-surface)', padding: '0.25rem', borderRadius: 'var(--radius-sm)' }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.55rem',
                border: 'none',
                borderRadius: '6px',
                fontFamily: 'var(--font-ui)',
                fontWeight: 700,
                cursor: 'pointer',
                background: mode === 'login' ? 'var(--color-white)' : 'transparent',
                color: mode === 'login' ? 'var(--color-red)' : 'var(--color-text-muted)',
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              style={{
                flex: 1,
                padding: '0.55rem',
                border: 'none',
                borderRadius: '6px',
                fontFamily: 'var(--font-ui)',
                fontWeight: 700,
                cursor: 'pointer',
                background: mode === 'register' ? 'var(--color-white)' : 'transparent',
                color: mode === 'register' ? 'var(--color-red)' : 'var(--color-text-muted)',
              }}
            >
              Create Account
            </button>
          </div>

          <h2 style={{ fontSize: '1.35rem', marginBottom: '0.25rem' }}>
            {mode === 'login' && 'Welcome back'}
            {mode === 'register' && 'Create your ZAAP account'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'reset' && 'Set a new password'}
          </h2>
          <p style={{ color: 'var(--color-text-muted)', fontSize: '0.9rem', marginBottom: '1.15rem' }}>
            {mode === 'login' && 'Sign in to place orders, manage addresses, and track deliveries live.'}
            {mode === 'register' && 'Join ZAAP PIZZA for faster checkout and promo codes.'}
            {mode === 'forgot' && 'Enter your account email to generate a demo reset token.'}
            {mode === 'reset' && 'Enter the reset token and choose a new password (min 8 chars).'}
          </p>

          {error && <div role="alert" className="alert alert-error" style={{ marginBottom: '1rem' }}>{error}</div>}
          {success && <div role="status" className="alert alert-success" style={{ marginBottom: '1rem' }}>{success}</div>}
          {demoTokenNotice && mode === 'reset' && (
            <div className="alert alert-info" style={{ marginBottom: '1rem', fontSize: '0.84rem', wordBreak: 'break-all' }}>
              <strong>Demo Reset Token:</strong> <code>{demoTokenNotice}</code>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {mode === 'register' && (
              <>
                <div className="form-field">
                  <label htmlFor="auth-name">Full Name</label>
                  <input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Priya Deshmukh"
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="auth-phone">Mobile Number (10 digits, optional)</label>
                  <input
                    id="auth-phone"
                    name="phone"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    pattern="[6-9]\d{9}"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                  />
                </div>
              </>
            )}

            {(mode === 'login' || mode === 'register' || mode === 'forgot') && (
              <div className="form-field">
                <label htmlFor="auth-email">Email Address</label>
                <input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete={mode === 'register' ? 'email' : 'username'}
                  autoCapitalize="none"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </div>
            )}

            {mode === 'reset' && (
              <div className="form-field">
                <label htmlFor="auth-reset-token">Reset Token</label>
                <input
                  id="auth-reset-token"
                  name="token"
                  type="text"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  placeholder="Paste reset token"
                />
              </div>
            )}

            {mode !== 'forgot' && (
              <div className="form-field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label htmlFor="auth-password">
                    {mode === 'reset' ? 'New Password' : 'Password'}
                  </label>
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword((v) => !v)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.25rem',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    {showPassword ? <><EyeOff size={14} /> Hide</> : <><Eye size={14} /> Show</>}
                  </button>
                </div>
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={mode === 'login' ? 1 : 8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'login' ? 'Enter your password' : 'Minimum 8 characters'}
                />
              </div>
            )}

            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign In'
                  : mode === 'register'
                    ? 'Create Account'
                    : mode === 'forgot'
                      ? 'Generate Reset Token'
                      : 'Update Password'}
              <ArrowRight size={17} />
            </button>
          </form>

          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.85rem' }}>
            {mode === 'login' ? (
              <button
                type="button"
                onClick={() => { setMode('forgot'); setError(''); setSuccess(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--color-red)', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
              >
                <KeyRound size={14} /> Forgot password?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
                style={{ background: 'none', border: 'none', color: 'var(--color-red)', fontWeight: 700, cursor: 'pointer' }}
              >
                Back to Sign In
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
