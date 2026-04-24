import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function Register() {
  const { register, login } = useAuth();
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await register(name, email, password);
      // auto login
      await login(email, password);
      nav('/dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'تعذر إنشاء الحساب');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card" style={{ maxWidth: 520, margin: '0 auto' }}>
      <h1 style={{ marginTop: 0 }}>تسجيل حساب جديد</h1>
      <p className="muted" style={{ marginTop: 0, lineHeight: 1.9 }}>
        أنشئ حساب علشان تقدر تنضم للمبادرات وتقيّمها وتكتب تعليق باسمك.
      </p>

      {error && <div className="card" style={{ borderColor: '#fca5a5' }}>{error}</div>}

      <form onSubmit={onSubmit} style={{ display: 'grid', gap: 10 }}>
        <div>
          <label className="muted">الاسم</label>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً: أحمد المصري" />
        </div>
        <div>
          <label className="muted">البريد الإلكتروني</label>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="example@mail.com" />
        </div>
        <div>
          <label className="muted">كلمة المرور</label>
          <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="******" />
        </div>

        <button className="btn primary" type="submit" disabled={loading}>
          {loading ? 'جاري إنشاء الحساب...' : 'إنشاء حساب'}
        </button>
      </form>

      <div style={{ marginTop: 12 }} className="muted">
        لديك حساب بالفعل؟ <Link to="/login" style={{ color: 'var(--green-700)', fontWeight: 800 }}>سجّل دخول</Link>
      </div>
    </div>
  );
}
