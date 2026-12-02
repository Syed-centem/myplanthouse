import React from 'react';

export default function SkeletonCard() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="skeleton" style={{ aspectRatio: '4 / 5', width: '100%', borderRadius: 0 }} />
      <div className="product-body">
        <div className="skeleton" style={{ height: 14, width: '45%' }} />
        <div className="skeleton" style={{ height: 22, width: '80%' }} />
        <div className="skeleton" style={{ height: 14, width: '65%' }} />
        <div className="skeleton" style={{ height: 24, width: '40%', marginTop: 8 }} />
      </div>
    </div>
  );
}
