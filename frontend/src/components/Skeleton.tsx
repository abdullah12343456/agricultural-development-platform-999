import React from 'react';

export function SkeletonLine({ w = '100%', h = 12 }: { w?: string | number; h?: number }) {
  return <div className="sk" style={{ width: w, height: h }} />;
}

export function SkeletonCard() {
  return (
    <div className="card hover">
      <div className="sk" style={{ height: 160, borderRadius: 14 }} />
      <div style={{ marginTop: 10, display: 'grid', gap: 8 }}>
        <SkeletonLine w="70%" h={14} />
        <SkeletonLine w="90%" />
        <SkeletonLine w="80%" />
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <SkeletonLine w={80} h={28} />
          <SkeletonLine w={110} h={28} />
        </div>
      </div>
    </div>
  );
}
