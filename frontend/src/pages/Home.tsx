import React, { useEffect, useMemo, useState } from 'react';
import { assetUrl } from '../utils/assets';
import api from '../api/client';
import InitiativeCard, { InitiativeListItem } from '../components/InitiativeCard';
import { Link } from 'react-router-dom';

type Filters = { types: string[]; sectors: string[] };

const tips = [
  { title: 'رشّد استهلاك المياه', body: 'استخدم الري بالتنقيط قدر الإمكان، وجدول الري حسب احتياج النبات وتوقيت اليوم.' },
  { title: 'قلّل المخلفات والحرق', body: 'بدل الحرق، حوّل المخلفات الزراعية لسماد عضوي (كومبوست) يحسّن التربة.' },
  { title: 'حافظ على خصوبة التربة', body: 'نوّع المحاصيل (دورة زراعية) واستخدم أسمدة عضوية لتقليل تدهور التربة.' },
  { title: 'احمِ الملقحات', body: 'قلل المبيدات الضارة وادعم وجود النحل؛ لأنه عنصر أساسي لزيادة الإنتاج.' },
  { title: 'ازرع شجرة', body: 'شجرة واحدة بتفرق: ظل، هواء أنقى، وتقليل آثار التصحر.' },
  { title: 'شارك المعرفة', body: 'انقل تجربتك للمزارعين حوالينك وشارك في مبادرات التدريب والتوعية.' },
];

export default function Home() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [sector, setSector] = useState('');
  const [items, setItems] = useState<InitiativeListItem[]>([]);
  const [filters, setFilters] = useState<Filters>({ types: [], sectors: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const params = useMemo(() => {
    const p: any = {};
    if (q.trim()) p.q = q.trim();
    if (type) p.type = type;
    if (sector) p.sector = sector;
    return p;
  }, [q, type, sector]);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await api.get('/initiatives/public', { params });
      setItems((resp.data as any).initiatives);
      setFilters((resp.data as any).filters);
    } catch (e: any) {
      setError(e?.response?.data?.message || 'حدث خطأ أثناء تحميل المبادرات');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q, params.type, params.sector]);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero" style={{ overflow: 'hidden' }}>
        <div>
          <h1 style={{ margin: '0 0 8px', fontSize: 34, lineHeight: 1.2 }}>
            مع بعض… نزرع أمل ونبني مستقبل أخضر 🌿
          </h1>
          <p className="muted" style={{ margin: 0, lineHeight: 1.9 }}>
            منصة التنمية الزراعية بتجمع المبادرات الزراعية في مكان واحد: تقدر تتصفح، تبحث، تنضم، وتشارك رأيك بتقييم وتعليق —
            علشان كل مبادرة تتحسن وتكبر بأثر حقيقي على أرض الواقع.
          </p>

          <div style={{ marginTop: 12 }} className="kpis">
            <div className="kpi">🌱 مبادرات متنوعة</div>
            <div className="kpi">⭐ تقييمات ومراجعات</div>
            <div className="kpi">🤝 انضم وساهم</div>
            <div className="kpi">🔔 إشعارات</div>
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="btn primary" to="/register">ابدأ الآن</Link>
            <Link className="btn" to="/dashboard">أنشئ مبادرة</Link>
          </div>
        </div>

        <div style={{ display: 'grid', gap: 10 }}>
          <img src={assetUrl('images/fields1.jpg')} alt="fields" style={{ width: 320, maxWidth: '100%', borderRadius: 14, border: '1px solid var(--border)' }} />
          <div style={{ display: 'flex', gap: 10 }}>
            <img src={assetUrl('images/seedling.jpg')} alt="seedling" style={{ width: 155, borderRadius: 14, border: '1px solid var(--border)' }} />
            <img src={assetUrl('images/sunset.jpg')} alt="sunset" style={{ width: 155, borderRadius: 14, border: '1px solid var(--border)' }} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>ابحث عن مبادرة</h2>
        <div className="muted" style={{ marginTop: -6, marginBottom: 10 }}>
          جرّب تبحث عن: <b>مبادرة الخير</b>، <b>مبادرة الإحسان</b>، <b>مبادرة شباب المستقبل</b>، <b>مبادرة مصر الأمل</b>
        </div>

        <div className="row">
          <div>
            <label className="muted">بحث</label>
            <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="اكتب اسم المبادرة أو كلمة مفتاحية..." />
          </div>
          <div>
            <label className="muted">نوع المبادرة</label>
            <select className="select" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">الكل</option>
              {filters.types.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="muted">القطاع</label>
            <select className="select" value={sector} onChange={(e) => setSector(e.target.value)}>
              <option value="">الكل</option>
              {filters.sectors.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
          <div className="muted">عدد المبادرات: {items.length}</div>
          <button className="btn" onClick={() => { setQ(''); setType(''); setSector(''); }}>
            مسح الفلاتر
          </button>
        </div>
      </div>

      {error && <div className="card" style={{ borderColor: '#fca5a5' }}>{error}</div>}
      {loading ? (
        <div className="card">جاري التحميل...</div>
      ) : (
        <div className="grid cols-2">
          {items.map((it) => (
            <InitiativeCard key={it.id} item={it} />
          ))}
          {items.length === 0 && <div className="card">لا توجد مبادرات مطابقة.</div>}
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>نصائح سريعة للمحافظة على البيئة الزراعية</h2>
        <p className="muted" style={{ marginTop: -6, lineHeight: 1.9 }}>
          خطوات بسيطة تقدر تعملها النهارده… وتأثيرها كبير بكرة. شارك النصايح دي مع اللي حواليك 💚
        </p>

        <div className="grid cols-3" style={{ marginTop: 10 }}>
          {tips.map((t) => (
            <div key={t.title} className="card hover">
              <div style={{ fontWeight: 900, marginBottom: 6 }}>{t.title}</div>
              <div className="muted" style={{ lineHeight: 1.9 }}>{t.body}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card hero">
        <img src={assetUrl('images/fields2.jpg')} alt="fields" />
        <div>
          <h2 style={{ marginTop: 0 }}>ازاي تساهم بسرعة؟</h2>
          <ul style={{ margin: 0, paddingRight: 18, lineHeight: 2 }}>
            <li>سجل حساب مجاني وادخل لوحة المستخدم.</li>
            <li>انضم لأي مبادرة مناسبة ليك بضغطة واحدة.</li>
            <li>قيّم المبادرة من نجمة لـ 5 نجوم وسيب تعليق واضح.</li>
            <li>لو عندك فكرة… أنشئ مبادرة جديدة وخلّي الناس تنضم ليها.</li>
          </ul>
          <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <Link className="btn primary" to="/register">سجل وابدأ</Link>
            <Link className="btn" to="/login">عندي حساب</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
