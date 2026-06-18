import { useState, useEffect, useRef } from 'react';
import { X, Lock, User, Eye, EyeOff, AlertCircle, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AdminLoginModal({ onClose }) {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [username,    setUsername]    = useState('');
  const [password,    setPassword]    = useState('');
  const [showPass,    setShowPass]    = useState(false);
  const [error,       setError]       = useState('');
  const [loading,     setLoading]     = useState(false);
  const [success,     setSuccess]     = useState(false);
  const userRef = useRef(null);

  // Focus username on open
  useEffect(() => { userRef.current?.focus(); }, []);

  // Close on Escape
  useEffect(() => {
    const handler = e => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username.trim() || !password) { setError('Please enter both username and password.'); return; }

    setLoading(true);
    setError('');

    const result = await login(username, password);

    if (result.success) {
      setSuccess(true);
      setTimeout(() => { onClose(); navigate('/admin'); }, 800);
    } else {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-card">

        {/* Header */}
        <div className="modal-header">
          <div className="modal-header-logo">
            <img
              src="/logo.png"
              alt="UK Textiles"
              onError={e => { e.target.style.display = 'none'; }}
            />
          </div>
          <h2>Admin Login</h2>
          <p>EDP HelpDesk Management</p>
          <button className="modal-close" onClick={onClose} aria-label="Close"><X size={14} /></button>
        </div>

        {/* Body */}
        <div className="modal-body">
          {success ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{
                width: 56, height: 56, borderRadius: '50%',
                background: '#ECFDF5', border: '2px solid #6EE7B7',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto 12px', animation: 'popIn 0.3s var(--ease-bounce)'
              }}>
                <ShieldCheck size={26} color="#10B981" />
              </div>
              <p style={{ fontWeight: 600, color: 'var(--ink-1)' }}>Authenticated!</p>
              <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginTop: 4 }}>Redirecting to Admin Dashboard…</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate>
              {/* Username */}
              <div className="form-field">
                <label htmlFor="admin-user">Username</label>
                <div style={{ position: 'relative' }}>
                  <User size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input
                    id="admin-user"
                    type="text"
                    ref={userRef}
                    value={username}
                    onChange={e => { setUsername(e.target.value); setError(''); }}
                    placeholder="Enter username"
                    autoComplete="username"
                    style={{ paddingLeft: 36 }}
                    className={error ? 'error' : ''}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="form-field">
                <label htmlFor="admin-pass">Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                  <input
                    id="admin-pass"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    placeholder="Enter password"
                    autoComplete="current-password"
                    style={{ paddingLeft: 36, paddingRight: 38 }}
                    className={error ? 'error' : ''}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', display: 'flex', padding: 4 }}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div className="form-error" style={{ marginBottom: 14 }}>
                  <AlertCircle size={13} />
                  {error}
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                className="btn btn-primary btn-full"
                disabled={loading}
                style={{ marginTop: 4 }}
              >
                {loading ? (
                  <>
                    <span style={{
                      width: 16, height: 16,
                      border: '2px solid rgba(255,255,255,0.35)',
                      borderTopColor: 'white',
                      borderRadius: '50%',
                      animation: 'spin 0.7s linear infinite',
                      display: 'inline-block'
                    }} />
                    Authenticating…
                  </>
                ) : 'Sign In to Admin Panel'}
              </button>

              <p style={{ textAlign: 'center', fontSize: '0.75rem', color: 'var(--muted)', marginTop: 14 }}>
                For EDP/Admin team only.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
