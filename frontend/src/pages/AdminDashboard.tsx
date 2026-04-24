import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { fmtDate } from '../utils/date';
import { assetUrl } from '../utils/assets';

type User = { id: string; name: string; email: string; role: 'USER' | 'ADMIN'; isActive: boolean; createdAt: string };
type AdminInitiative = { id: string; title: string; status: 'OPEN' | 'CLOSED'; initiativeType: string; sector: string; createdAt: string; owner: { id: string; name: string; email: string }; participants: number; ratingAvg: number; reviewsCount: number };
type Product = { id: string; name: string; category: string; imageUrl: string; description: string; marketPrice: string; quantityText: string; annualProduction: string; annualTrade: string; annualProductionUnit: string; annualTradeUnit: string; featured: boolean; createdAt: string; owner: { name: string; email: string }; ratingAvg: number; reviewsCount: number };
type Review = { id: string; type: 'initiative' | 'product'; targetTitle: string; rating: number; comment: string; createdAt: string; user: { name: string; email: string } };
type Notification = { id: string; type: string; title: string; createdAt: string };

type Tab = 'overview' | 'users' | 'initiatives' | 'products' | 'reviews';

const emptyProduct = {
  name: '',
  category: 'محاصيل',
  imageUrl: '/images/agri-wheat.jpg',
  description: '',
  marketPrice: '',
  quantityText: '',
  annualProduction: '',
  annualTrade: '',
  annualProductionUnit: '',
  annualTradeUnit: '',
  featured: false
};

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>('overview');
  const [users, setUsers] = useState<User[]>([]);
  const [initiatives, setInitiatives] = useState<AdminInitiative[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [stats, setStats] = useState({ users: 0, initiatives: 0, products: 0, reviews: 0, notifications: 0 });
  const [msg, setMsg] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<any>(emptyProduct);
  const [editingId, setEditingId] = useState<string | null>(null);

  const tabs: { key: Tab; label: string }[] = [
    { key: 'overview', label: 'نظرة عامة' },
    { key: 'users', label: 'المستخدمين' },
    { key: 'initiatives', label: 'المبادرات' },
    { key: 'products', label: 'المنتجات' },
    { key: 'reviews', label: 'التعليقات والتقييمات' }
  ];

  async function load() {
    const [overview, u, i, p, r] = await Promise.all([
      api.get('/admin/overview'),
      api.get('/admin/users'),
      api.get('/initiatives/admin/all'),
      api.get('/admin/products'),
      api.get('/admin/reviews')
    ]);
    setStats((overview.data as any).stats);
    setNotifications((overview.data as any).notifications);
    setUsers((u.data as any).users);
    setInitiatives((i.data as any).initiatives);
    setProducts((p.data as any).products);
    setReviews((r.data as any).reviews);
  }

  useEffect(() => {
    load().catch(() => setMsg('تعذر تحميل بيانات لوحة التحكم'));
  }, []);

  async function toggleUser(user: User) {
    setMsg(null);
    await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
    setMsg('تم تحديث حالة المستخدم ✅');
    await load();
  }

  async function toggleInitiativeStatus(item: AdminInitiative) {
    await api.patch(`/admin/initiatives/${item.id}/status`, { status: item.status === 'OPEN' ? 'CLOSED' : 'OPEN' });
    setMsg('تم تحديث حالة المبادرة ✅');
    await load();
  }

  function startEditProduct(product: Product) {
    setEditingId(product.id);
    setEditingProduct({
      name: product.name,
      category: product.category,
      imageUrl: product.imageUrl,
      description: product.description,
      marketPrice: product.marketPrice,
      quantityText: product.quantityText,
      annualProduction: product.annualProduction,
      annualTrade: product.annualTrade,
      annualProductionUnit: product.annualProductionUnit,
      annualTradeUnit: product.annualTradeUnit,
      featured: product.featured
    });
    setTab('products');
  }

  async function saveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingId) return;
    await api.patch(`/admin/products/${editingId}`, editingProduct);
    setMsg('تم تعديل المنتج ✅');
    setEditingId(null);
    setEditingProduct(emptyProduct);
    await load();
  }

  async function deleteProduct(id: string) {
    if (!window.confirm('هل تريد حذف المنتج؟')) return;
    await api.delete(`/admin/products/${id}`);
    setMsg('تم حذف المنتج ✅');
    await load();
  }

  async function deleteReview(review: Review) {
    if (!window.confirm('هل تريد حذف التعليق/التقييم؟')) return;
    await api.delete(`/admin/reviews/${review.type}/${review.id}`);
    setMsg('تم حذف التعليق ✅');
    await load();
  }

  const latestUsers = useMemo(() => users.slice(0, 5), [users]);

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div className="card hero">
        <div>
          <h1 style={{ marginTop: 0 }}>لوحة تحكم الأدمن</h1>
          <p className="muted" style={{ marginTop: 0 }}>إدارة المستخدمين، المبادرات، المنتجات، التعليقات، والإشعارات من مكان واحد.</p>
          <div className="kpis">
            <div className="kpi">👤 مستخدمين: {stats.users}</div>
            <div className="kpi">🌱 مبادرات: {stats.initiatives}</div>
            <div className="kpi">🧺 منتجات: {stats.products}</div>
            <div className="kpi">⭐ تعليقات: {stats.reviews}</div>
          </div>
        </div>
        <img src={assetUrl('images/admin.svg')} alt="admin" />
      </div>

      {msg && <div className="card">{msg}</div>}

      <div className="card" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        {tabs.map((t) => (
          <button key={t.key} className={tab === t.key ? 'btn primary' : 'btn'} onClick={() => setTab(t.key)}>{t.label}</button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid cols-2">
          <div className="card">
            <h2 style={{ marginTop: 0 }}>آخر الإشعارات</h2>
            <table className="table">
              <thead><tr><th>النوع</th><th>الرسالة</th><th>التاريخ</th></tr></thead>
              <tbody>
                {notifications.map((n) => <tr key={n.id}><td>{n.type}</td><td>{n.title}</td><td>{fmtDate(n.createdAt)}</td></tr>)}
                {notifications.length === 0 && <tr><td colSpan={3}>لا توجد إشعارات.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h2 style={{ marginTop: 0 }}>آخر المستخدمين</h2>
            <table className="table">
              <thead><tr><th>الاسم</th><th>الإيميل</th><th>الحالة</th></tr></thead>
              <tbody>
                {latestUsers.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.isActive ? 'نشط' : 'موقوف'}</td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'users' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>إدارة المستخدمين</h2>
          <table className="table">
            <thead><tr><th>الاسم</th><th>الإيميل</th><th>الدور</th><th>الحالة</th><th>تاريخ التسجيل</th><th>إجراء</th></tr></thead>
            <tbody>
              {users.map((u) => <tr key={u.id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.isActive ? 'نشط' : 'موقوف'}</td><td>{fmtDate(u.createdAt)}</td><td><button className={u.isActive ? 'btn danger' : 'btn primary'} onClick={() => toggleUser(u)}>{u.isActive ? 'تعطيل' : 'تفعيل'}</button></td></tr>)}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'initiatives' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>إدارة المبادرات</h2>
          <table className="table">
            <thead><tr><th>العنوان</th><th>المالك</th><th>الإيميل</th><th>القطاع</th><th>الحالة</th><th>تقييم</th><th>إجراء</th></tr></thead>
            <tbody>
              {initiatives.map((i) => <tr key={i.id}><td>{i.title}</td><td>{i.owner.name}</td><td>{i.owner.email}</td><td>{i.sector}</td><td>{i.status === 'OPEN' ? 'مفتوحة' : 'مغلقة'}</td><td>{i.ratingAvg.toFixed(2)} ({i.reviewsCount})</td><td><button className="btn" onClick={() => toggleInitiativeStatus(i)}>{i.status === 'OPEN' ? 'إغلاق' : 'فتح'}</button></td></tr>)}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'products' && (
        <div style={{ display: 'grid', gap: 14 }}>
          {editingId && (
            <div className="card">
              <h2 style={{ marginTop: 0 }}>تعديل منتج زراعي</h2>
              <form onSubmit={saveProduct} style={{ display: 'grid', gap: 10 }}>
                <div className="row"><input className="input" placeholder="اسم المنتج" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} /><input className="input" placeholder="التصنيف" value={editingProduct.category} onChange={(e) => setEditingProduct({ ...editingProduct, category: e.target.value })} /></div>
                <input className="input" placeholder="رابط الصورة مثال: /images/agri-wheat.jpg" value={editingProduct.imageUrl} onChange={(e) => setEditingProduct({ ...editingProduct, imageUrl: e.target.value })} />
                <textarea className="textarea" placeholder="الوصف" value={editingProduct.description} onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })} />
                <div className="row"><input className="input" placeholder="السعر/السوق" value={editingProduct.marketPrice} onChange={(e) => setEditingProduct({ ...editingProduct, marketPrice: e.target.value })} /><input className="input" placeholder="الكميات" value={editingProduct.quantityText} onChange={(e) => setEditingProduct({ ...editingProduct, quantityText: e.target.value })} /></div>
                <div className="row"><input className="input" placeholder="الإنتاج السنوي" value={editingProduct.annualProduction} onChange={(e) => setEditingProduct({ ...editingProduct, annualProduction: e.target.value })} /><input className="input" placeholder="وحدة الإنتاج" value={editingProduct.annualProductionUnit} onChange={(e) => setEditingProduct({ ...editingProduct, annualProductionUnit: e.target.value })} /></div>
                <div className="row"><input className="input" placeholder="التصدير/التداول" value={editingProduct.annualTrade} onChange={(e) => setEditingProduct({ ...editingProduct, annualTrade: e.target.value })} /><input className="input" placeholder="وحدة التصدير" value={editingProduct.annualTradeUnit} onChange={(e) => setEditingProduct({ ...editingProduct, annualTradeUnit: e.target.value })} /></div>
                <label className="muted"><input type="checkbox" checked={editingProduct.featured} onChange={(e) => setEditingProduct({ ...editingProduct, featured: e.target.checked })} /> منتج مميز</label>
                <div style={{ display: 'flex', gap: 10 }}><button className="btn primary" type="submit">حفظ التعديل</button><button className="btn" type="button" onClick={() => { setEditingId(null); setEditingProduct(emptyProduct); }}>إلغاء</button></div>
              </form>
            </div>
          )}
          <div className="card">
            <h2 style={{ marginTop: 0 }}>إدارة المنتجات الزراعية</h2>
            <table className="table">
              <thead><tr><th>الصورة</th><th>المنتج</th><th>المالك</th><th>الإنتاج</th><th>التصدير</th><th>تقييم</th><th>إجراءات</th></tr></thead>
              <tbody>
                {products.map((p) => <tr key={p.id}><td><img src={assetUrl(p.imageUrl.replace(/^\//, ''))} alt={p.name} style={{ width: 60, height: 45, objectFit: 'cover', borderRadius: 8 }} /></td><td>{p.name}<br /><span className="muted">{p.category}</span></td><td>{p.owner.name}<br /><span className="muted">{p.owner.email}</span></td><td>{p.annualProduction} {p.annualProductionUnit}</td><td>{p.annualTrade} {p.annualTradeUnit}</td><td>{p.ratingAvg} ({p.reviewsCount})</td><td><button className="btn" onClick={() => startEditProduct(p)}>تعديل</button> <button className="btn danger" onClick={() => deleteProduct(p.id)}>حذف</button></td></tr>)}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="card">
          <h2 style={{ marginTop: 0 }}>إدارة التعليقات والتقييمات</h2>
          <table className="table">
            <thead><tr><th>النوع</th><th>على</th><th>المستخدم</th><th>الإيميل</th><th>التقييم</th><th>التعليق</th><th>إجراء</th></tr></thead>
            <tbody>
              {reviews.map((r) => <tr key={`${r.type}-${r.id}`}><td>{r.type === 'product' ? 'منتج' : 'مبادرة'}</td><td>{r.targetTitle}</td><td>{r.user.name}</td><td>{r.user.email}</td><td>{'⭐'.repeat(r.rating)}</td><td>{r.comment}</td><td><button className="btn danger" onClick={() => deleteReview(r)}>حذف</button></td></tr>)}
              {reviews.length === 0 && <tr><td colSpan={7}>لا توجد تعليقات.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
