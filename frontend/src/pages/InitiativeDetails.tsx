import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/assets';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import RatingStars from '../components/RatingStars';
import { useAuth } from '../auth/AuthContext';
import { fmtDate } from '../utils/date';

type Review = {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  user: { id: string; name: string };
};

type Initiative = {
  id: string;
  title: string;
  summary: string;
  description: string;
  location: string;
  durationM: number;
  participants: number;
  status: 'OPEN' | 'CLOSED' | string;
  initiativeType: string;
  sector: string;
  impact: string;
  createdAt: string;
  owner: { id: string; name: string };
};

function pickCover(title: string, type: string, sector: string) {
  const t = `${title} ${type} ${sector}`.toLowerCase();
  if (t.includes('تشجير') || t.includes('شجر') || t.includes('الشتلة') || t.includes('شتلة')) return assetUrl('images/seedling.jpg');
  if (t.includes('مصر الأمل') || t.includes('البيئة') || t.includes('نحل')) return assetUrl('images/sunset.jpg');
  if (t.includes('تدوير') || t.includes('مخلفات') || t.includes('استدامة')) return assetUrl('images/fields2.jpg');
  return assetUrl('images/fields1.jpg');
}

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
        width: 38,
        height: 38,
        fontSize: 14,
        background: `linear-gradient(135deg, hsl(${hue} 70% 45%), hsl(${(hue + 40) % 360} 70% 40%))`,
      }}
    >
      {initials(name)}
    </div>
  );
}

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      {Array.from({ length: 5 }).map((_, i) => {
        const n = i + 1;
        const active = n <= value;
        return (
          <button
            key={n}
            type="button"
            className="btn"
            onClick={() => onChange(n)}
            style={{
              padding: '8px 10px',
              borderRadius: 12,
              borderColor: active ? 'rgba(22,101,52,0.4)' : 'var(--border)',
              background: active ? 'rgba(22,101,52,0.12)' : 'transparent',
              fontSize: 16,
            }}
            aria-label={`تقييم ${n}`}
            title={`تقييم ${n}`}
          >
            {active ? '★' : '☆'}
          </button>
        );
      })}
      <span className="muted" style={{ marginRight: 8 }}>{value}/5</span>
    </div>
  );
}

export default function InitiativeDetails() {
  const { id } = useParams();
  const { isAuthed } = useAuth();
  const nav = useNavigate();

  const [initiative, setInitiative] = useState<Initiative | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingAvg, setRatingAvg] = useState(0);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState('');
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const cover = useMemo(() => initiative ? pickCover(initiative.title, initiative.initiativeType, initiative.sector) : assetUrl('images/fields1.jpg'), [initiative]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await api.get(`/initiatives/public/${id}`);
      const data = resp.data as any;
      setInitiative(data.initiative);
      setReviews(data.reviews);
      setRatingAvg(data.ratingAvg);
      setReviewsCount(data.reviewsCount);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'تعذر تحميل تفاصيل المبادرة');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function join() {
    setActionMsg(null);
    try {
      const resp = await api.post(`/initiatives/${id}/join`);
      setActionMsg('تم الانضمام بنجاح ✅');
      if (initiative) {
        setInitiative({ ...initiative, participants: (resp.data as any).participants ?? initiative.participants });
      }
    } catch (e: any) {
      if (e?.response?.status === 401) {
        nav('/login');
        return;
      }
      setActionMsg(e?.response?.data?.message || 'تعذر الانضمام');
    }
  }

  async function submitReview() {
    setActionMsg(null);
    try {
      await api.post(`/initiatives/${id}/review`, { rating: myRating, comment: myComment });
      setActionMsg('تم نشر تقييمك ✅');
      setMyComment('');
      await load();
    } catch (e: any) {
      if (e?.response?.status === 401) {
        nav('/login');
        return;
      }
      setActionMsg(e?.response?.data?.message || 'تعذر إرسال التقييم');
    }
  }

  if (loading) return <div className="card">جاري التحميل...</div>;
  if (error) return <div className="card" style={{ borderColor: '#fca5a5' }}>{error}</div>;
  if (!initiative) return <div className="card">غير موجود</div>;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero" style={{ overflow: 'hidden', padding: 0 }}>
        <div
          style={{
            height: 220,
            backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.35), rgba(0,0,0,0.05)), url(${cover})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        />
        <div style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to="/" className="btn">← رجوع</Link>
            <div className="badge">{initiative.initiativeType}</div>
          </div>

          <h1 style={{ margin: '10px 0 6px' }}>{initiative.title}</h1>
          <div className="muted">بواسطة: {initiative.owner.name} • {fmtDate(initiative.createdAt)}</div>

          <div style={{ marginTop: 10 }} className="kpis">
            <div className="kpi">📍 {initiative.location}</div>
            <div className="kpi">🏷 {initiative.sector}</div>
            <div className="kpi">👥 {initiative.participants} مشارك</div>
            <div className="kpi">📌 {initiative.status === 'OPEN' ? 'مفتوحة' : 'مغلقة'}</div>
          </div>

          <div style={{ marginTop: 10 }}>
            <RatingStars value={ratingAvg} />
            <span className="muted" style={{ marginRight: 10 }}>متوسط: {ratingAvg.toFixed(2)} • {reviewsCount} مراجعة</span>
          </div>

          {isAuthed ? (
            <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn primary" onClick={join} disabled={initiative.status !== 'OPEN'}>
                انضم للمبادرة
              </button>
            </div>
          ) : (
            <div style={{ marginTop: 14 }} className="muted">
              للتفاعل (انضمام/تقييم) يجب تسجيل الدخول.
            </div>
          )}

          {actionMsg && <div style={{ marginTop: 12 }} className="card">{actionMsg}</div>}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>وصف المبادرة</h2>
        <p style={{ lineHeight: 1.95, marginTop: 6 }}>{initiative.description}</p>

        <div style={{ marginTop: 12 }}>
          <div className="muted">الأثر المتوقع:</div>
          <div style={{ fontWeight: 900 }}>{initiative.impact || '—'}</div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>التقييمات والمراجعات</h2>

        {isAuthed && (
          <div className="card" style={{ background: 'rgba(22,101,52,0.08)', borderColor: 'rgba(22,101,52,0.18)' }}>
            <h3 style={{ marginTop: 0 }}>اكتب رأيك (هيظهر باسمك)</h3>

            <div style={{ marginBottom: 10 }}>
              <div className="muted" style={{ marginBottom: 6 }}>اختار تقييم من نجمة لـ 5 نجوم</div>
              <StarInput value={myRating} onChange={setMyRating} />
            </div>

            <div>
              <label className="muted">تعليق</label>
              <input
                className="input"
                value={myComment}
                onChange={(e) => setMyComment(e.target.value)}
                placeholder="مثلاً: عاش ولاد مصر.. مبادرة محترمة جدًا!"
              />
            </div>

            <div style={{ marginTop: 10 }}>
              <button className="btn primary" onClick={submitReview} disabled={!myComment.trim()}>
                نشر التقييم
              </button>
            </div>
          </div>
        )}

        <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
          {reviews.map((r) => (
            <div key={r.id} className="card hover">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={r.user.name} />
                  <div>
                    <div style={{ fontWeight: 900 }}>{r.user.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{fmtDate(r.createdAt)}</div>
                  </div>
                </div>
                <div>
                  <RatingStars value={r.rating} />
                </div>
              </div>

              <div style={{ marginTop: 10, lineHeight: 1.95 }}>{r.comment || '—'}</div>
            </div>
          ))}
          {reviews.length === 0 && <div className="card">لا توجد مراجعات بعد.</div>}
        </div>
      </div>
    </div>
  );
}
