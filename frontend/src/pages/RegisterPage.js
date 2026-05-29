import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState('create'); // 'create' | 'join'
  const [form, setForm] = useState({ name: '', email: '', password: '', organizationName: '', organizationId: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password };
      if (mode === 'create') payload.organizationName = form.organizationName;
      else payload.organizationId = form.organizationId;
      await register(payload);
      toast.success('Account created!');
      navigate('/');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'radial-gradient(ellipse at 80% 50%, rgba(99,102,241,0.08) 0%, transparent 60%), var(--bg-base)' }}>
      <style>{`
        .auth-card { background: var(--bg-surface); border: 1px solid var(--border); border-radius: 16px; padding: 40px; width: 100%; max-width: 420px; }
        .form-group { margin-bottom: 16px; }
        .form-label { display: block; font-size: 13px; font-weight: 500; color: var(--text-secondary); margin-bottom: 6px; }
        .form-input { width: 100%; padding: 10px 14px; background: var(--bg-elevated); border: 1px solid var(--border); border-radius: var(--radius-sm); color: var(--text-primary); font-size: 14px; transition: border-color 0.15s; outline: none; }
        .form-input:focus { border-color: var(--accent); }
        .btn-primary { width: 100%; padding: 11px; background: var(--accent); color: white; border: none; border-radius: var(--radius-sm); font-size: 14px; font-weight: 600; transition: all 0.15s; margin-top: 8px; }
        .btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .mode-toggle { display: flex; gap: 4px; background: var(--bg-elevated); padding: 4px; border-radius: var(--radius-sm); margin-bottom: 24px; }
        .mode-btn { flex: 1; padding: 7px; background: none; border: none; color: var(--text-secondary); font-size: 13px; font-weight: 500; border-radius: 5px; transition: all 0.15s; }
        .mode-btn.active { background: var(--bg-surface); color: var(--text-primary); box-shadow: 0 1px 4px rgba(0,0,0,0.3); }
      `}</style>
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 24 }}>
          <div style={{ width: 36, height: 36, background: 'var(--accent)', borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: 'white' }}>T</div>
          <span style={{ fontSize: 18, fontWeight: 700 }}>Create account</span>
        </div>

        <div className="mode-toggle">
          <button className={`mode-btn${mode === 'create' ? ' active' : ''}`} onClick={() => setMode('create')}>New organization</button>
          <button className={`mode-btn${mode === 'join' ? ' active' : ''}`} onClick={() => setMode('join')}>Join existing</button>
        </div>

        <form onSubmit={handleSubmit}>
          {['name', 'email', 'password'].map(field => (
            <div className="form-group" key={field}>
              <label className="form-label">{field.charAt(0).toUpperCase() + field.slice(1)}</label>
              <input className="form-input" type={field === 'password' ? 'password' : field === 'email' ? 'email' : 'text'}
                required value={form[field]} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} />
            </div>
          ))}
          {mode === 'create' ? (
            <div className="form-group">
              <label className="form-label">Organization name</label>
              <input className="form-input" type="text" required value={form.organizationName}
                onChange={e => setForm(f => ({ ...f, organizationName: e.target.value }))} />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>You'll be the ADMIN</p>
            </div>
          ) : (
            <div className="form-group">
              <label className="form-label">Organization ID</label>
              <input className="form-input" type="text" required placeholder="UUID from your admin"
                value={form.organizationId} onChange={e => setForm(f => ({ ...f, organizationId: e.target.value }))} />
            </div>
          )}
          <button className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Creating…' : 'Create account'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'var(--text-secondary)' }}>
          Already have an account? <Link to="/login" style={{ color: 'var(--accent-hover)' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
