import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      nav('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذر تسجيل الدخول');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 520, margin: '0 auto' }}>
      <h1 style={{ marginTop: 0 }}>تسجيل الدخول</h1>
      <p className="muted" style={{ marginTop: 0 }}>ادخل بياناتك للوصول للمنصة.</p>

      {error && <div className="card" style={{ borderColor: '#fca5a5' }}>{error}</div>}

      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
        <div>
          <label className="muted">البريد الإلكتروني</label>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@mail.com" />
        </div>
        <div>
          <label className="muted">كلمة المرور</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="******" />
        </div>

        <button className="btn primary" type="submit" disabled={loading}>
          {loading ? 'جاري الدخول...' : 'دخول'}
        </button>
      </form>

      <div style={{ marginTop: 12 }} className="muted">
        ليس لديك حساب؟ <Link to="/register" style={{ color: 'var(--green-700)', fontWeight: 700 }}>سجل الآن</Link>
      </div>
    </div>
  );
}
