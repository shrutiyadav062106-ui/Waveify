import React from 'react';

export const CardSkeleton = () => (
  <div className="skeleton-card">
    <div className="skeleton-img"></div>
    <div className="skeleton-text" style={{ width: '80%' }}></div>
    <div className="skeleton-text" style={{ width: '60%' }}></div>
  </div>
);

export const CardGridSkeleton = ({ count = 6 }) => (
  <div className="skeleton-grid">
    {Array.from({ length: count }).map((_, i) => (
      <CardSkeleton key={i} />
    ))}
  </div>
);

export const RowSkeleton = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '12px 16px', width: '100%' }}>
    <div className="skeleton-text" style={{ width: '24px', height: '16px' }}></div>
    <div className="skeleton-img" style={{ width: '40px', height: '40px', aspectRatio: '1', borderRadius: '4px' }}></div>
    <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
      <div className="skeleton-text" style={{ width: '40%' }}></div>
      <div className="skeleton-text" style={{ width: '20%' }}></div>
    </div>
    <div className="skeleton-text" style={{ width: '60px' }}></div>
    <div className="skeleton-text" style={{ width: '40px' }}></div>
  </div>
);

export const ListSkeleton = ({ count = 5 }) => (
  <div className="skeleton-container">
    {Array.from({ length: count }).map((_, i) => (
      <RowSkeleton key={i} />
    ))}
  </div>
);

export const DetailSkeleton = () => (
  <div style={{ display: 'flex', gap: '24px', padding: '20px 0', width: '100%' }}>
    <div className="skeleton-img" style={{ width: '180px', height: '180px', borderRadius: '12px' }}></div>
    <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '16px', flexGrow: 1 }}>
      <div className="skeleton-text" style={{ width: '20%' }}></div>
      <div className="skeleton-text" style={{ width: '60%', height: '40px' }}></div>
      <div className="skeleton-text" style={{ width: '40%' }}></div>
    </div>
  </div>
);
