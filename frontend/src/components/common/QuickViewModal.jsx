import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Sun, Droplets, PawPrint, ShoppingBag, ArrowRight } from 'lucide-react';
import BotanicalImage from './BotanicalImage';
import { useCart } from '../../context/CartContext';
import { formatINR, formatLabel } from '../../utils/format';

export default function QuickViewModal({ product, onClose }) {
  const { addToCart } = useCart();
  const [selectedVariant, setSelectedVariant] = useState(product?.variants?.[0] || null);
  const [qty, setQty] = useState(1);

  if (!product) return null;

  const activePrice = selectedVariant ? selectedVariant.finalPrice : product.basePrice;
  const activeStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;

  return (
    <div className="backdrop backdrop-center" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ padding: 28, position: 'relative' }}>
        <button
          type="button"
          onClick={onClose}
          className="icon-btn"
          style={{ position: 'absolute', top: 18, right: 18 }}
          aria-label="Close quick view"
        >
          <X size={18} />
        </button>

        <div className="pdp-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 28, alignItems: 'start' }}>
          <div style={{ borderRadius: 16, overflow: 'hidden', aspectRatio: '4 / 5', background: 'var(--cream-dark)' }}>
            <BotanicalImage src={product.primaryImageUrl} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <span className="eyebrow">{product.categoryName}</span>
            <h2 style={{ fontSize: '1.9rem' }}>{product.name}</h2>
            {product.botanicalName && (
              <p style={{ fontStyle: 'italic', color: 'var(--ink-muted)', marginTop: -8 }}>{product.botanicalName}</p>
            )}

            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
              <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--forest)' }}>{formatINR(activePrice)}</span>
              {product.compareAtPrice && (
                <span className="price-compare">{formatINR(product.compareAtPrice)}</span>
              )}
              <span className="badge badge-sage">{activeStock > 0 ? `${activeStock} in conservatory` : 'Sold out'}</span>
            </div>

            <p style={{ color: 'var(--ink-muted)', fontSize: '0.94rem' }}>{product.shortDescription}</p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              <span className="badge badge-cream"><Sun size={13} /> {formatLabel(product.sunlight)}</span>
              <span className="badge badge-cream"><Droplets size={13} /> {formatLabel(product.watering)}</span>
              {product.petFriendly && <span className="badge badge-sage"><PawPrint size={13} /> Pet Friendly</span>}
            </div>

            {product.variants?.length > 0 && (
              <div>
                <p style={{ fontSize: '0.82rem', fontWeight: 700, marginBottom: 8 }}>Select Size & Planter</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {product.variants.map((v) => {
                    const active = selectedVariant?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariant(v)}
                        style={{
                          padding: '9px 14px',
                          borderRadius: 10,
                          border: active ? '2px solid var(--forest)' : '1px solid var(--border)',
                          background: active ? 'var(--sage)' : 'var(--white)',
                          fontSize: '0.82rem',
                          fontWeight: 600,
                          textAlign: 'left'
                        }}
                      >
                        <div>{v.sizeLabel}</div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>{v.planterOption} · {formatINR(v.finalPrice)}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginTop: 8 }}>
              <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 999, background: 'var(--white)' }}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} style={{ border: 'none', background: 'none', padding: '10px 14px', fontWeight: 700 }}>-</button>
                <span style={{ minWidth: 24, textAlign: 'center', fontWeight: 600 }}>{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(activeStock || 10, q + 1))} style={{ border: 'none', background: 'none', padding: '10px 14px', fontWeight: 700 }}>+</button>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1 }}
                disabled={activeStock <= 0}
                onClick={() => {
                  addToCart(product, selectedVariant, qty, true);
                  onClose();
                }}
              >
                <ShoppingBag size={16} />
                Add to Bag
              </button>
            </div>

            <Link
              to={`/product/${product.slug}`}
              onClick={onClose}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.88rem', fontWeight: 600, color: 'var(--accent)', marginTop: 4 }}
            >
              View full care profile & verified reviews <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
