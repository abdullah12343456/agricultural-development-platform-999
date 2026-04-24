import React from 'react';

export default function RatingStars({ value }: { value: number }) {
  const v = Math.max(0, Math.min(5, value));
  const full = Math.floor(v);
  const half = v - full >= 0.5;
  const stars = Array.from({ length: 5 }).map((_, i) => {
    if (i < full) return '★';
    if (i === full && half) return '⯪';
    return '☆';
  });

  return (
    <span title={`${v.toFixed(1)} / 5`} style={{ letterSpacing: 2 }}>
      {stars.join(' ')}
    </span>
  );
}
