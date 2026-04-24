import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

function initials(name?: string) {
  if (!name) return '؟';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  const v = (first + last).trim();
  return v || name[0] || '؟';
}

function Avatar({ name }: { name?: string }) {
  const seed = useMemo(() => (name || 'user').split('').reduce((a, c) => a + c.charCodeAt(0), 0), [name]);
  const hue = seed % 360;
  return (
    <div
      className="avatar"
      title={name || ''}
      style={{
        background: `linear-gradient(135deg, hsl(${hue} 70% 45%), hsl(${(hue + 40) % 360} 70% 40%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const { isAuthed, user, logout } = useAuth();
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const t = localStorage.getItem('theme');
    return (t === 'dark' || t === 'light') ? (t as any) : 'light';
  });

  useEffect(() => {
    document.body.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <Link to="/" className="brand">
            <span className="brand-dot" />
            <span>منصة التنمية الزراعية</span>
          </Link>

          <nav className="nav-actions">
            <NavLink to="/" className="btn">الرئيسية</NavLink>
            <NavLink to="/agri-products" className="btn">المنتجات الزراعية</NavLink>

            {isAuthed && <NavLink to="/dashboard" className="btn">لوحة المستخدم</NavLink>}
            {isAuthed && user?.role === 'ADMIN' && <NavLink to="/admin" className="btn">لوحة الأدمن</NavLink>}

            <button
              className="btn"
              onClick={() => setTheme((p) => (p === 'light' ? 'dark' : 'light'))}
              title={theme === 'light' ? 'تفعيل الوضع الداكن' : 'تفعيل الوضع الفاتح'}
            >
              {theme === 'light' ? '🌙 داكن' : '☀️ فاتح'}
            </button>

            {!isAuthed ? (
              <>
                <NavLink to="/login" className="btn primary">دخول</NavLink>
                <NavLink to="/register" className="btn">تسجيل</NavLink>
              </>
            ) : (
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="user-chip">
                  <Avatar name={user?.name} />
                  <div className="user-chip-text">
                    <div style={{ fontWeight: 800, lineHeight: 1.1 }}>{user?.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{user?.role === 'ADMIN' ? 'مشرف' : 'مستخدم'}</div>
                  </div>
                </div>
                <button className="btn danger" onClick={() => logout()}>خروج</button>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="container">{children}</main>

      <footer className="container" style={{ paddingTop: 0, paddingBottom: 26 }}>
        <div className="card footer">
          <div style={{ fontWeight: 900, fontSize: 16 }}>منصة التنمية الزراعية</div>
          <div className="muted" style={{ marginTop: 4 }}>
            مصنوع بكل حب وفخر 💚
          </div>
          <div style={{ marginTop: 10 }}>
            <span className="muted">للتواصل: </span>
            <span style={{ fontWeight: 900, letterSpacing: 1 }}>01095621812</span>
          </div>
        </div>
      </footer>
    </>
  );
}
