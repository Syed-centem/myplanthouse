import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingBag, Truck, Tag, ArrowRight } from 'lucide-react';
import BotanicalImage from '../common/BotanicalImage';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';
import { formatINR } from '../../utils/format';

export default function CartDrawer() {
  const {
    cart,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeFromCart,
    appliedCoupon,
    applyPromoCode,
    clearCoupon
  } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [promoInput, setPromoInput] = useState('');
  const [applying, setApplying] = useState(false);

  if (!drawerOpen) return null;

  const progress = Math.min(100, (Number(cart.subtotal) / Number(cart.freeShippingThreshold || 999)) * 100);
  const discount = Number(appliedCoupon?.discountAmount || 0);
  const estimatedTotal = Math.max(0, Number(cart.subtotal) - discount);

  const handleApplyPromo = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    setApplying(true);
    try {
      const res = await applyPromoCode(promoInput.trim());
      showToast(`Code ${res.code} applied!`);
      setPromoInput('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setApplying(false);
    }
  };

  return (
    <div className="backdrop no-print" onClick={() => setDrawerOpen(false)} role="dialog" aria-modal="true" aria-label="Shopping bag">
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'var(--white)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingBag size={20} color="var(--forest)" />
            <h3 style={{ fontSize: '1.25rem' }}>Your Botanical Bag ({cart.totalItems})</h3>
          </div>
          <button type="button" className="icon-btn" onClick={() => setDrawerOpen(false)} aria-label="Close bag">
            <X size={18} />
          </button>
        </div>

        {/* Free Shipping Progress */}
        <div style={{ padding: '14px 24px', background: 'var(--sage)', borderBottom: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', fontWeight: 600, color: 'var(--forest)' }}>
            <Truck size={16} />
            {Number(cart.remainingForFreeShipping) <= 0 ? (
              <span>You have unlocked complimentary Eco-Crate shipping!</span>
            ) : (
              <span>Add {formatINR(cart.remainingForFreeShipping)} more for complimentary shipping</span>
            )}
          </div>
          <div style={{ height: 6, background: 'rgba(27,67,50,0.16)', borderRadius: 99, marginTop: 8, overflow: 'hidden' }}>
            <div style={{ width: `${progress}%`, height: '100%', background: 'var(--forest)', transition: 'width 0.3s ease' }} />
          </div>
        </div>

        {/* Cart Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '18px 24px', display: 'flex', flexDirection: 'column', gap: 14 }}>
          {cart.items.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '56px 16px' }}>
              <ShoppingBag size={42} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
              <h4 style={{ fontSize: '1.25rem', marginBottom: 6 }}>Your bag is still quiet</h4>
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginBottom: 20 }}>
                Explore rare Monsteras, terracotta planters, and organic tonics.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/shop');
                }}
              >
                Explore Conservatory
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.id} className="card" style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                <div style={{ width: 74, height: 88, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                  <BotanicalImage src={item.primaryImageUrl} alt={item.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--forest-deep)' }}>{item.productName}</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 2 }}>{item.variantLabel}</div>
                  <div style={{ fontWeight: 700, color: 'var(--forest)', marginTop: 6 }}>{formatINR(item.lineTotal)}</div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 999 }}>
                      <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)} style={{ border: 'none', background: 'none', padding: '4px 10px', fontWeight: 700 }}>-</button>
                      <span style={{ minWidth: 20, textAlign: 'center', fontSize: '0.84rem', fontWeight: 600 }}>{item.quantity}</span>
                      <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)} style={{ border: 'none', background: 'none', padding: '4px 10px', fontWeight: 700 }}>+</button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      style={{ background: 'none', border: 'none', color: 'var(--ink-muted)', padding: 4 }}
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cart.items.length > 0 && (
          <div style={{ padding: '18px 24px', borderTop: '1px solid var(--border)', background: 'var(--white)', display: 'flex', flexDirection: 'column', gap: 12 }}>
            <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: 8 }}>
              <div style={{ position: 'relative', flex: 1 }}>
                <Tag size={14} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                <input
                  className="input"
                  style={{ paddingLeft: 32, paddingTop: 9, paddingBottom: 9, fontSize: '0.86rem' }}
                  placeholder="Promo code (GREEN20, PLANT100)"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-outline btn-sm" disabled={applying}>
                {applying ? '...' : 'Apply'}
              </button>
            </form>

            {appliedCoupon && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem', background: 'var(--sage)', padding: '7px 12px', borderRadius: 8 }}>
                <span><strong>{appliedCoupon.code}</strong>: {appliedCoupon.description}</span>
                <button type="button" onClick={clearCoupon} style={{ background: 'none', border: 'none', color: 'var(--forest)', fontWeight: 700 }}>Remove</button>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Subtotal</span>
              <span style={{ fontWeight: 600 }}>{formatINR(cart.subtotal)}</span>
            </div>
            {discount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem', color: 'var(--success)' }}>
                <span>Promo Savings</span>
                <span>-{formatINR(discount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.08rem', fontWeight: 700, color: 'var(--forest-deep)' }}>
              <span>Estimated Total</span>
              <span>{formatINR(estimatedTotal)}</span>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%' }}
              onClick={() => {
                setDrawerOpen(false);
                navigate('/checkout');
              }}
            >
              Proceed to Checkout <ArrowRight size={16} />
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
