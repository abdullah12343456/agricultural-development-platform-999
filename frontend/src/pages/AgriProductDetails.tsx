import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/assets';
import { Link, useNavigate, useParams } from 'react-router-dom';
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

type Product = {
  id: string;
  name: string;
  category: string;
  imageUrl: string;
  description: string;
  marketPrice: string;
  quantityText: string;
  annualProduction: string;
  annualTrade: string;
  annualProductionUnit: string;
  annualTradeUnit: string;
  featured: boolean;
  createdAt: string;
  owner: { id: string; name: string };
};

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
          >
            {active ? '★' : '☆'}
          </button>
        );
      })}
      <span className="muted" style={{ marginRight: 8 }}>{value}/5</span>
    </div>
  );
}

function formatCompactNumber(value: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return new Intl.NumberFormat('ar-EG').format(n);
}

export default function AgriProductDetails() {
  const { id } = useParams();
  const nav = useNavigate();
  const { isAuthed } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [ratingAvg, setRatingAvg] = useState(0);
  const [reviewsCount, setReviewsCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [myRating, setMyRating] = useState(5);
  const [myComment, setMyComment] = useState('');

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get(`/agri-products/public/${id}`);
      const data = response.data as any;
      setProduct(data.product);
      setReviews(data.reviews);
      setRatingAvg(data.ratingAvg);
      setReviewsCount(data.reviewsCount);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'تعذر تحميل المنتج');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, [id]);

  async function submitReview() {
    setActionMsg(null);
    try {
      await api.post(`/agri-products/${id}/review`, { rating: myRating, comment: myComment });
      setActionMsg('تم نشر تقييمك على المنتج ✅');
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
  if (!product) return <div className="card">المنتج غير موجود.</div>;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero" style={{ padding: 0, overflow: 'hidden' }}>
        <img src={assetUrl(product.imageUrl.replace(/^\//, ''))} alt={product.name} style={{ width: '100%', maxWidth: '100%', height: 340, objectFit: 'cover', border: 'none', borderRadius: 0 }} />
        <div style={{ padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <Link to="/agri-products" className="btn">← رجوع للمنتجات</Link>
            <div className="badge">{product.category}</div>
          </div>

          <h1 style={{ margin: '12px 0 8px' }}>{product.name}</h1>
          <div className="muted">تمت الإضافة بواسطة: {product.owner.name} • {fmtDate(product.createdAt)}</div>

          <div className="kpis" style={{ marginTop: 12 }}>
            <div className="kpi">💰 {product.marketPrice || 'سعر السوق غير محدد'}</div>
            <div className="kpi">📦 {product.quantityText || 'الكميات حسب المتاح'}</div>
            <div className="kpi">🌾 {formatCompactNumber(product.annualProduction)} {product.annualProductionUnit}</div>
            <div className="kpi">🚚 {formatCompactNumber(product.annualTrade)} {product.annualTradeUnit}</div>
          </div>

          <div style={{ marginTop: 12 }}>
            <RatingStars value={ratingAvg} />
            <span className="muted" style={{ marginRight: 10 }}>متوسط: {ratingAvg.toFixed(2)} • {reviewsCount} مراجعة</span>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>وصف المنتج</h2>
        <p style={{ lineHeight: 1.95, margin: 0 }}>{product.description}</p>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>التعليقات والتقييمات</h2>

        {isAuthed ? (
          <div className="card" style={{ background: 'rgba(22,101,52,0.08)', borderColor: 'rgba(22,101,52,0.18)', marginBottom: 14 }}>
            <h3 style={{ marginTop: 0 }}>أضف تقييمك</h3>
            <div style={{ marginBottom: 10 }}>
              <div className="muted" style={{ marginBottom: 6 }}>اختار التقييم</div>
              <StarInput value={myRating} onChange={setMyRating} />
            </div>
            <div>
              <label className="muted">التعليق</label>
              <input className="input" value={myComment} onChange={(e) => setMyComment(e.target.value)} placeholder="اكتب رأيك في المنتج أو الأسعار أو الكميات" />
            </div>
            <div style={{ marginTop: 10 }}>
              <button className="btn primary" onClick={submitReview} disabled={!myComment.trim()}>نشر التقييم</button>
            </div>
          </div>
        ) : (
          <div className="card" style={{ marginBottom: 14 }}>لازم تسجل دخول عشان تقدر تضيف تعليق أو تقييم.</div>
        )}

        {actionMsg && <div className="card" style={{ marginBottom: 14 }}>{actionMsg}</div>}

        <div style={{ display: 'grid', gap: 10 }}>
          {reviews.map((review) => (
            <div key={review.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <Avatar name={review.user.name} />
                  <div>
                    <div style={{ fontWeight: 800 }}>{review.user.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>{fmtDate(review.createdAt)}</div>
                  </div>
                </div>
                <RatingStars value={review.rating} />
              </div>
              <div style={{ marginTop: 10, lineHeight: 1.9 }}>{review.comment}</div>
            </div>
          ))}
          {reviews.length === 0 && <div className="card">لا توجد تعليقات على هذا المنتج حتى الآن.</div>}
        </div>
      </div>
    </div>
  );
}
