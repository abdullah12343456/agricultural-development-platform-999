import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/assets';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/client';
import RatingStars from '../components/RatingStars';
import { useAuth } from '../auth/AuthContext';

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
  ratingAvg: number;
  reviewsCount: number;
};

function formatCompactNumber(value: string) {
  const n = Number(value);
  if (!Number.isFinite(n)) return value;
  return new Intl.NumberFormat('ar-EG').format(n);
}

function AnimatedNumber({ value }: { value: string }) {
  const target = Number(value);
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(target)) return;
    let frame = 0;
    const duration = 1200;
    const startedAt = performance.now();

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);

  if (!Number.isFinite(target)) return <>{value}</>;
  return <>{new Intl.NumberFormat('ar-EG').format(display)}</>;
}

function TopProductCard({ product }: { product: Product }) {
  return (
    <div className="card hover top-product-card" style={{ padding: 0, overflow: 'hidden' }}>
      <img src={assetUrl(product.imageUrl.replace(/^\//, ''))} alt={product.name} className="product-cover" />
      <div style={{ padding: 14, display: 'grid', gap: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start', flexWrap: 'wrap' }}>
          <div>
            <div className="badge">{product.category}</div>
            <h3 style={{ margin: '10px 0 4px' }}>{product.name}</h3>
          </div>
          <div className="muted" style={{ fontSize: 13 }}>
            <RatingStars value={product.ratingAvg} />
            <div>{product.reviewsCount} مراجعة</div>
          </div>
        </div>

        <p className="muted" style={{ margin: 0, lineHeight: 1.9 }}>{product.description}</p>

        <div className="grid cols-2" style={{ gap: 10 }}>
          <div className="kpi" style={{ display: 'grid', gap: 4 }}>
            <div className="muted">الإنتاج السنوي</div>
            <div style={{ fontSize: 24, fontWeight: 900 }}><AnimatedNumber value={product.annualProduction} /></div>
            <div className="muted" style={{ fontSize: 12 }}>{product.annualProductionUnit}</div>
          </div>
          <div className="kpi" style={{ display: 'grid', gap: 4 }}>
            <div className="muted">التداول / الصادرات</div>
            <div style={{ fontSize: 24, fontWeight: 900 }}><AnimatedNumber value={product.annualTrade} /></div>
            <div className="muted" style={{ fontSize: 12 }}>{product.annualTradeUnit}</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <div className="muted">سعر السوق</div>
            <div style={{ fontWeight: 800 }}>{product.marketPrice}</div>
          </div>
          <Link className="btn primary" to={`/agri-products/${product.id}`}>عرض التفاصيل</Link>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product }: { product: Product }) {
  return (
    <div className="card hover" style={{ padding: 0, overflow: 'hidden' }}>
      <img src={assetUrl(product.imageUrl.replace(/^\//, ''))} alt={product.name} className="product-cover" />
      <div style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div>
            <div className="badge">{product.category}</div>
            <h3 style={{ margin: '10px 0 6px' }}>{product.name}</h3>
          </div>
          <div style={{ textAlign: 'left' }}>
            <RatingStars value={product.ratingAvg} />
            <div className="muted" style={{ fontSize: 12 }}>{product.reviewsCount} مراجعة</div>
          </div>
        </div>

        <p className="muted" style={{ lineHeight: 1.9 }}>{product.description.slice(0, 140)}...</p>

        <div className="row" style={{ marginBottom: 10 }}>
          <div className="kpi" style={{ minWidth: 0 }}>
            <div className="muted">الإنتاج</div>
            <div style={{ fontWeight: 900 }}>{formatCompactNumber(product.annualProduction)}</div>
          </div>
          <div className="kpi" style={{ minWidth: 0 }}>
            <div className="muted">التداول</div>
            <div style={{ fontWeight: 900 }}>{formatCompactNumber(product.annualTrade)}</div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="muted">{product.quantityText}</div>
          <Link className="btn" to={`/agri-products/${product.id}`}>التفاصيل والتعليقات</Link>
        </div>
      </div>
    </div>
  );
}

const productTemplates = [
  { label: 'القطن', imageUrl: '/images/agri-cotton.jpg', category: 'محاصيل استراتيجية' },
  { label: 'القمح', imageUrl: '/images/agri-wheat.jpg', category: 'حبوب' },
  { label: 'الموالح', imageUrl: '/images/agri-oranges.jpg', category: 'فاكهة' },
  { label: 'الليمون', imageUrl: '/images/agri-limes.jpg', category: 'فاكهة' }
];

export default function AgriculturalProducts() {
  const nav = useNavigate();
  const { isAuthed } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [uploadPreview, setUploadPreview] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    category: 'محاصيل',
    imageUrl: '/images/agri-wheat.jpg',
    description: '',
    marketPrice: '',
    quantityText: '',
    annualProduction: '',
    annualTrade: '',
    annualProductionUnit: 'طن تقريباً سنوياً',
    annualTradeUnit: 'طن تداول / صادرات تقريباً سنوياً'
  });

  const featuredProducts = useMemo(() => products.filter((product) => product.featured), [products]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/agri-products/public');
      setProducts((response.data as any).products);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'حدث خطأ أثناء تحميل المنتجات الزراعية');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMsg('من فضلك اختر صورة صحيحة');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMsg('حجم الصورة لازم يكون أقل من 2 ميجا');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      setForm((prev) => ({ ...prev, imageUrl: result }));
      setUploadPreview(result);
      setMsg('تم اختيار الصورة بنجاح');
    };
    reader.readAsDataURL(file);
  }

  async function submitProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api.post('/agri-products', form);
      setMsg('تمت إضافة المنتج الزراعي بنجاح ✅');
      setForm({
        name: '',
        category: 'محاصيل',
        imageUrl: '/images/agri-wheat.jpg',
        description: '',
        marketPrice: '',
        quantityText: '',
        annualProduction: '',
        annualTrade: '',
        annualProductionUnit: 'طن تقريباً سنوياً',
        annualTradeUnit: 'طن تداول / صادرات تقريباً سنوياً'
      });
      setUploadPreview(null);
      await load();
    } catch (e: any) {
      if (e?.response?.status === 401) {
        nav('/login');
        return;
      }
      setMsg(e?.response?.data?.message || 'تعذر إضافة المنتج');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero" style={{ overflow: 'hidden' }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: 32 }}>المنتجات الزراعية</h1>
          <p className="muted" style={{ margin: 0, lineHeight: 1.95 }}>
            صفحة مخصصة لعرض أهم المنتجات الزراعية في مصر مثل القطن والقمح والموالح، مع وصف مبسط لكل منتج،
            وأرقام الإنتاج السنوي والتداول أو الصادرات، بالإضافة إلى إمكانية إضافة منتجات جديدة والتعليق عليها وتقييمها.
          </p>

          <div className="kpis" style={{ marginTop: 14 }}>
            <div className="kpi">🌾 محاصيل استراتيجية</div>
            <div className="kpi">🍊 موالح وفاكهة</div>
            <div className="kpi">⭐ تقييمات وتعليقات</div>
            <div className="kpi">➕ إضافة منتجات جديدة</div>
          </div>
        </div>

        <div className="hero-stack-grid">
          <img src={assetUrl('images/agri-wheat.jpg')} alt="القمح" />
          <div style={{ display: 'flex', gap: 10 }}>
            <img src={assetUrl('images/agri-cotton.jpg')} alt="القطن" style={{ width: 135 }} />
            <img src={assetUrl('images/agri-oranges.jpg')} alt="الموالح" style={{ width: 135 }} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>أهم المنتجات الزراعية في مصر</h2>
        <p className="muted" style={{ marginTop: -6, lineHeight: 1.9 }}>
          في الأعلى عرض سريع للمنتجات الأبرز داخل الصفحة. الأرقام تتحرك بشكل بصري لتوضيح حجم الإنتاج أو التداول السنوي بصورة جذابة.
        </p>
        <div className="grid cols-3" style={{ marginTop: 10 }}>
          {featuredProducts.map((product) => (
            <TopProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>إضافة منتج زراعي جديد</h2>
        {!isAuthed && (
          <div className="card" style={{ marginBottom: 10 }}>
            لتضيف منتج جديد لازم تسجل دخول الأول.
          </div>
        )}
        {msg && <div className="card" style={{ marginBottom: 10 }}>{msg}</div>}

        <form onSubmit={submitProduct} style={{ display: 'grid', gap: 10 }}>
          <div className="row">
            <div>
              <label className="muted">اسم المنتج</label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="مثلاً: الذرة الشامية" required />
            </div>
            <div>
              <label className="muted">التصنيف</label>
              <input className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="حبوب / فاكهة / محاصيل استراتيجية" />
            </div>
          </div>

          <div className="row">
            <div>
              <label className="muted">اختيار صورة جاهزة</label>
              <select className="select" value={uploadPreview ? '' : form.imageUrl} onChange={(e) => { setUploadPreview(null); setForm({ ...form, imageUrl: e.target.value }); }}>
                <option value="" disabled>اختر صورة جاهزة</option>
                {productTemplates.map((item) => (
                  <option key={item.imageUrl} value={item.imageUrl}>{item.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="muted">رفع صورة من الجهاز</label>
              <input className="input" type="file" accept="image/*" onChange={handleImageUpload} />
            </div>
            <div>
              <label className="muted">سعر السوق</label>
              <input className="input" value={form.marketPrice} onChange={(e) => setForm({ ...form, marketPrice: e.target.value })} placeholder="مثلاً: 18,000 جنيه للطن تقريباً" />
            </div>
          </div>

          <div className="card" style={{ padding: 12 }}>
            <div className="muted" style={{ marginBottom: 8 }}>معاينة الصورة</div>
            <img src={uploadPreview || assetUrl(form.imageUrl.replace(/^\//, ''))} alt="معاينة المنتج" className="product-cover" style={{ maxWidth: 260, borderRadius: 16 }} />
          </div>

          <div>
            <label className="muted">وصف المنتج</label>
            <textarea className="textarea" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="اكتب وصف مبسط للمنتج الزراعي وأهميته واستخداماته" />
          </div>

          <div className="row">
            <div>
              <label className="muted">الكميات المتاحة</label>
              <input className="input" value={form.quantityText} onChange={(e) => setForm({ ...form, quantityText: e.target.value })} placeholder="مثلاً: كميات موسمية متاحة حسب الحصاد" />
            </div>
            <div>
              <label className="muted">الإنتاج السنوي</label>
              <input className="input" value={form.annualProduction} onChange={(e) => setForm({ ...form, annualProduction: e.target.value.replace(/[^0-9]/g, '') })} placeholder="مثلاً: 2500000" />
            </div>
            <div>
              <label className="muted">التداول / الصادرات</label>
              <input className="input" value={form.annualTrade} onChange={(e) => setForm({ ...form, annualTrade: e.target.value.replace(/[^0-9]/g, '') })} placeholder="مثلاً: 600000" />
            </div>
          </div>

          <div className="row">
            <div>
              <label className="muted">وحدة الإنتاج</label>
              <input className="input" value={form.annualProductionUnit} onChange={(e) => setForm({ ...form, annualProductionUnit: e.target.value })} />
            </div>
            <div>
              <label className="muted">وحدة التداول</label>
              <input className="input" value={form.annualTradeUnit} onChange={(e) => setForm({ ...form, annualTradeUnit: e.target.value })} />
            </div>
          </div>

          <button className="btn primary" type="submit" disabled={!isAuthed}>إضافة المنتج</button>
        </form>
      </div>

      {error && <div className="card" style={{ borderColor: '#fca5a5' }}>{error}</div>}
      {loading ? (
        <div className="card">جاري تحميل المنتجات...</div>
      ) : (
        <div className="grid cols-2">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
          {products.length === 0 && <div className="card">لا توجد منتجات زراعية حالياً.</div>}
        </div>
      )}
    </div>
  );
}
