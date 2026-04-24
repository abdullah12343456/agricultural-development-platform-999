import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { Link } from 'react-router-dom';
import { fmtDate } from '../utils/date';
import { assetUrl } from '../utils/assets';

type Initiative = { id: string; title: string; summary: string; location: string; durationM: number; participants: number; status: 'OPEN' | 'CLOSED'; initiativeType: string; sector: string; impact: string; createdAt: string };
type Notification = { id: string; type: string; title: string; createdAt: string };

export default function Dashboard() {
  const { user } = useAuth();
  const [created, setCreated] = useState<Initiative[]>([]);
  const [joined, setJoined] = useState<Initiative[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [msg, setMsg] = useState<string | null>(null);

  const [form, setForm] = useState({ title: '', summary: '', description: '', location: '', durationM: 60, initiativeType: 'تشجير', sector: 'الزراعة', impact: '' });
  const [productForm, setProductForm] = useState({
    name: '',
    category: 'محاصيل',
    imageUrl: '/images/agri-wheat.jpg',
    description: '',
    marketPrice: '',
    quantityText: '',
    annualProduction: '',
    annualTrade: '',
    annualProductionUnit: 'طن سنوياً',
    annualTradeUnit: 'طن تصدير/تداول',
    featured: false
  });

  async function load() {
    const [a, n] = await Promise.all([api.get('/initiatives'), api.get('/notifications')]);
    setCreated((a.data as any).created);
    setJoined((a.data as any).joined);
    setNotifications((n.data as any).notifications);
  }

  useEffect(() => { load(); }, []);

  async function createInitiative(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api.post('/initiatives', form);
      setMsg('تم إنشاء المبادرة، وظهرت عند الأدمن في لوحة التحكم ✅');
      setForm({ title: '', summary: '', description: '', location: '', durationM: 60, initiativeType: 'تشجير', sector: 'الزراعة', impact: '' });
      await load();
    } catch (err: any) {
      setMsg(err?.response?.data?.message || 'تعذر إنشاء المبادرة');
    }
  }

  async function createProduct(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    try {
      await api.post('/agri-products', productForm);
      setMsg('تم إضافة المنتج الزراعي، وهيظهر عند الأدمن في لوحة التحكم ✅');
      setProductForm({ name: '', category: 'محاصيل', imageUrl: '/images/agri-wheat.jpg', description: '', marketPrice: '', quantityText: '', annualProduction: '', annualTrade: '', annualProductionUnit: 'طن سنوياً', annualTradeUnit: 'طن تصدير/تداول', featured: false });
    } catch (err: any) {
      setMsg(err?.response?.data?.message || 'تعذر إضافة المنتج');
    }
  }

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero">
        <div>
          <h1 style={{ marginTop: 0 }}>لوحة المستخدم</h1>
          <div className="muted">مرحباً {user?.name} 👋</div>
          <div className="kpis" style={{ marginTop: 10 }}>
            <div className="kpi">🧩 مبادراتي: {created.length}</div>
            <div className="kpi">🤝 منضم لها: {joined.length}</div>
            <div className="kpi">🔔 إشعارات: {notifications.length}</div>
          </div>
        </div>
        <img src={assetUrl('images/dashboard.svg')} alt="dashboard" />
      </div>

      {msg && <div className="card">{msg}</div>}

      <div className="grid cols-2">
        <div className="card">
          <h2 style={{ marginTop: 0 }}>إنشاء مبادرة جديدة</h2>
          <form onSubmit={createInitiative} style={{ display: 'grid', gap: 10 }}>
            <div className="row"><input className="input" placeholder="العنوان" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /><input className="input" placeholder="الموقع" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div className="row"><input className="input" placeholder="نوع المبادرة" value={form.initiativeType} onChange={(e) => setForm({ ...form, initiativeType: e.target.value })} /><input className="input" placeholder="القطاع" value={form.sector} onChange={(e) => setForm({ ...form, sector: e.target.value })} /><input className="input" type="number" placeholder="المدة" value={form.durationM} onChange={(e) => setForm({ ...form, durationM: Number(e.target.value) })} /></div>
            <input className="input" placeholder="ملخص" value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
            <textarea className="textarea" placeholder="الوصف" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <input className="input" placeholder="الأثر المتوقع" value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} />
            <button className="btn primary" type="submit">إنشاء مبادرة</button>
          </form>
        </div>

        <div className="card">
          <h2 style={{ marginTop: 0 }}>إضافة منتج زراعي</h2>
          <form onSubmit={createProduct} style={{ display: 'grid', gap: 10 }}>
            <div className="row"><input className="input" placeholder="اسم المنتج" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} required /><input className="input" placeholder="التصنيف" value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} /></div>
            <input className="input" placeholder="رابط الصورة مثال: /images/agri-wheat.jpg" value={productForm.imageUrl} onChange={(e) => setProductForm({ ...productForm, imageUrl: e.target.value })} />
            <textarea className="textarea" placeholder="وصف المنتج" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
            <div className="row"><input className="input" placeholder="السعر أو حالة السوق" value={productForm.marketPrice} onChange={(e) => setProductForm({ ...productForm, marketPrice: e.target.value })} /><input className="input" placeholder="الكميات المتاحة" value={productForm.quantityText} onChange={(e) => setProductForm({ ...productForm, quantityText: e.target.value })} /></div>
            <div className="row"><input className="input" placeholder="الإنتاج السنوي" value={productForm.annualProduction} onChange={(e) => setProductForm({ ...productForm, annualProduction: e.target.value })} /><input className="input" placeholder="وحدة الإنتاج" value={productForm.annualProductionUnit} onChange={(e) => setProductForm({ ...productForm, annualProductionUnit: e.target.value })} /></div>
            <div className="row"><input className="input" placeholder="التصدير/التداول" value={productForm.annualTrade} onChange={(e) => setProductForm({ ...productForm, annualTrade: e.target.value })} /><input className="input" placeholder="وحدة التصدير" value={productForm.annualTradeUnit} onChange={(e) => setProductForm({ ...productForm, annualTradeUnit: e.target.value })} /></div>
            <button className="btn primary" type="submit">إضافة منتج</button>
          </form>
        </div>
      </div>

      <div className="grid cols-2">
        <div className="card"><h2 style={{ marginTop: 0 }}>مبادراتي</h2><div style={{ display: 'grid', gap: 10 }}>{created.map((i) => <div key={i.id} className="card"><div style={{ fontWeight: 700 }}>{i.title}</div><div className="muted">{i.location} • {fmtDate(i.createdAt)}</div><div style={{ marginTop: 10 }}><Link to={`/initiatives/${i.id}`} className="btn primary">عرض</Link></div></div>)}{created.length === 0 && <div className="card">لم تنشئ أي مبادرات بعد.</div>}</div></div>
        <div className="card"><h2 style={{ marginTop: 0 }}>المبادرات المنضم لها</h2><div style={{ display: 'grid', gap: 10 }}>{joined.map((i) => <div key={i.id} className="card"><div style={{ fontWeight: 700 }}>{i.title}</div><div className="muted">{i.location} • {fmtDate(i.createdAt)}</div><div style={{ marginTop: 10 }}><Link to={`/initiatives/${i.id}`} className="btn">عرض</Link></div></div>)}{joined.length === 0 && <div className="card">لم تنضم لأي مبادرة بعد.</div>}</div></div>
      </div>

      <div className="card">
        <h2 style={{ marginTop: 0 }}>الإشعارات</h2>
        <table className="table"><thead><tr><th>النوع</th><th>العنوان</th><th>التاريخ</th></tr></thead><tbody>{notifications.map((n) => <tr key={n.id}><td>{n.type}</td><td>{n.title}</td><td>{fmtDate(n.createdAt)}</td></tr>)}{notifications.length === 0 && <tr><td colSpan={3}>لا توجد إشعارات.</td></tr>}</tbody></table>
      </div>
    </div>
  );
}
