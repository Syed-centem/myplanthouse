import React from 'react';
import { Link } from 'react-router-dom';
import { Scale, ShoppingBag, Trash2, Check, X as XIcon, Star } from 'lucide-react';
import BotanicalImage from '../components/common/BotanicalImage';
import { useCompare } from '../context/CompareContext';
import { useCart } from '../context/CartContext';
import { formatINR, formatLabel } from '../utils/format';

export default function ComparePage() {
  const { compareList, removeFromCompare, clearCompare } = useCompare();
  const { addToCart } = useCart();

  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
        <div>
          <span className="eyebrow">Side-by-Side Matrix</span>
          <h1 style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.6rem)', marginTop: 6 }}>Botanical Comparator</h1>
          <p style={{ color: 'var(--ink-muted)', marginTop: 4 }}>Compare up to 3 plants or care items across light, watering, pet safety, and pricing.</p>
        </div>
        {compareList.length > 0 && (
          <button type="button" className="btn btn-outline btn-sm" onClick={clearCompare}>Clear All</button>
        )}
      </div>

      {compareList.length === 0 ? (
        <div className="card" style={{ padding: 52, textAlign: 'center' }}>
          <Scale size={44} color="var(--forest)" style={{ margin: '0 auto 14px' }} />
          <h2 style={{ fontSize: '1.5rem', marginBottom: 8 }}>No specimens selected yet</h2>
          <p style={{ color: 'var(--ink-muted)', marginBottom: 22 }}>
            Tap the <strong>Compare</strong> icon on any product card in the conservatory to compare up to 3 items side by side.
          </p>
          <Link to="/shop" className="btn btn-primary">Explore Conservatory</Link>
        </div>
      ) : (
        <div className="card" style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680 }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border)' }}>
                <th style={{ textAlign: 'left', padding: 18, width: 180, color: 'var(--ink-muted)', fontSize: '0.84rem' }}>Specification</th>
                {compareList.map((p) => (
                  <th key={p.id} style={{ padding: 18, textAlign: 'left', verticalAlign: 'top' }}>
                    <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', aspectRatio: '4 / 3', marginBottom: 12, background: 'var(--cream-dark)' }}>
                      <BotanicalImage src={p.primaryImageUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      <button
                        type="button"
                        onClick={() => removeFromCompare(p.id)}
                        className="icon-btn"
                        style={{ position: 'absolute', top: 8, right: 8, width: 30, height: 30 }}
                        aria-label={`Remove ${p.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    <Link to={`/product/${p.slug}`} style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', color: 'var(--forest-deep)' }}>
                      {p.name}
                    </Link>
                    <div style={{ fontSize: '0.78rem', fontStyle: 'italic', color: 'var(--ink-muted)', marginTop: 2 }}>{p.botanicalName}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                { label: 'Price', render: (p) => <strong style={{ color: 'var(--forest)', fontSize: '1.08rem' }}>{formatINR(p.basePrice)}</strong> },
                { label: 'Category', render: (p) => p.categoryName },
                { label: 'Sunlight', render: (p) => formatLabel(p.sunlight) },
                { label: 'Watering', render: (p) => formatLabel(p.watering) },
                {
                  label: 'Pet Friendly',
                  render: (p) =>
                    p.petFriendly ? (
                      <span className="badge badge-sage"><Check size={12} /> Pet Safe</span>
                    ) : (
                      <span className="badge badge-cream"><XIcon size={12} /> Keep Out of Reach</span>
                    )
                },
                { label: 'Air Purifying', render: (p) => (p.airPurifying ? 'Yes — Natural Filter' : 'Standard') },
                { label: 'Specimen Size', render: (p) => formatLabel(p.plantSize) },
                { label: 'Care Level', render: (p) => formatLabel(p.careLevel) },
                {
                  label: 'Customer Rating',
                  render: (p) => (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Star size={14} fill="#C86D51" color="#C86D51" /> {Number(p.ratingAvg || 4.8).toFixed(1)}
                    </span>
                  )
                },
                { label: 'Stock', render: (p) => (p.stockQuantity > 0 ? `${p.stockQuantity} ready to ship` : 'Out of stock') }
              ].map((row) => (
                <tr key={row.label} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '13px 18px', fontWeight: 700, fontSize: '0.86rem', color: 'var(--ink-muted)' }}>{row.label}</td>
                  {compareList.map((p) => (
                    <td key={p.id} style={{ padding: '13px 18px', fontSize: '0.92rem' }}>{row.render(p)}</td>
                  ))}
                </tr>
              ))}
              <tr>
                <td style={{ padding: 18 }} />
                {compareList.map((p) => (
                  <td key={p.id} style={{ padding: 18 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={p.stockQuantity <= 0}
                      onClick={() => addToCart(p, p.variants?.[0] || null, 1, true)}
                    >
                      <ShoppingBag size={14} /> Add to Bag
                    </button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
