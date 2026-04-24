import React, { useMemo } from 'react';
import { assetUrl } from '../utils/assets';
import { Link } from 'react-router-dom';
import RatingStars from './RatingStars';

export type InitiativeListItem = {
  id: string;
  title: string;
  summary: string;
  location: string;
  durationM: number;
  participants: number;
  status: 'OPEN' | 'CLOSED' | string;
  initiativeType: string;
  sector: string;
  impact: string;
  createdAt: string;
  owner: { id: string; name: string };
  ratingAvg: number;
  reviewsCount: number;
};

function pickCover(title: string, type: string, sector: string) {
  const t = `${title} ${type} ${sector}`.toLowerCase();
  if (t.includes('تشجير') || t.includes('شجر') || t.includes('الشتلة') || t.includes('شتلة')) return assetUrl('images/seedling.jpg');
  if (t.includes('مصر الأمل') || t.includes('البيئة') || t.includes('نحل')) return assetUrl('images/sunset.jpg');
  if (t.includes('تدوير') || t.includes('مخلفات') || t.includes('استدامة')) return assetUrl('images/fields2.jpg');
  return assetUrl('images/fields1.jpg');
}

export default function InitiativeCard({ item }: { item: InitiativeListItem }) {
  const cover = useMemo(() => pickCover(item.title, item.initiativeType, item.sector), [item.title, item.initiativeType, item.sector]);

  return (
    <div className="card hover" style={{ overflow: 'hidden', padding: 0 }}>
      <div
        style={{
          height: 150,
          backgroundImage: `linear-gradient(90deg, rgba(0,0,0,0.20), rgba(0,0,0,0.05)), url(${cover})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      />
      <div style={{ padding: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ margin: '0 0 6px', fontSize: 18 }}>{item.title}</h3>
            <div className="muted" style={{ marginBottom: 10, lineHeight: 1.8 }}>{item.summary}</div>
          </div>
          <div className="badge">{item.initiativeType}</div>
        </div>

        <div className="row" style={{ marginTop: 10 }}>
          <div className="kpi">📍 {item.location}</div>
          <div className="kpi">⏱ {item.durationM} دقيقة</div>
          <div className="kpi">👥 {item.participants} مشارك</div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12, gap: 10, flexWrap: 'wrap' }}>
          <div>
            <RatingStars value={item.ratingAvg} />
            <span className="muted" style={{ marginRight: 10 }}>({item.reviewsCount})</span>
          </div>
          <Link to={`/initiatives/${item.id}`} className="btn primary">عرض التفاصيل</Link>
        </div>

        {item.status !== 'OPEN' && (
          <div className="muted" style={{ marginTop: 10, fontSize: 13 }}>
            ⚠️ هذه المبادرة مغلقة حاليًا
          </div>
        )}
      </div>
    </div>
  );
}
