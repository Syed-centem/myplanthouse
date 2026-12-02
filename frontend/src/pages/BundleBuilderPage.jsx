import React, { useEffect, useState } from 'react';
import { Check, Sparkles, ShoppingBag, ArrowRight, ArrowLeft } from 'lucide-react';
import api from '../api/client';
import BotanicalImage from '../components/common/BotanicalImage';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

export default function BundleBuilderPage() {
  const { addToCart, applyPromoCode, setDrawerOpen } = useCart();
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [plants, setPlants] = useState([]);
  const [pots, setPots] = useState([]);
  const [careItems, setCareItems] = useState([]);
  const [selected, setSelected] = useState([]);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [inRes, outRes, potRes, fertRes, soilRes] = await Promise.all([
          api.get('/products', { params: { category: 'indoor-plants', size: 12 } }),
          api.get('/products', { params: { category: 'outdoor-plants', size: 6 } }),
          api.get('/products', { params: { category: 'ceramic-planters', size: 8 } }),
          api.get('/products', { params: { category: 'fertilizers', size: 6 } }),
          api.get('/products', { params: { category: 'potting-soil', size: 6 } })
        ]);
        setPlants([...(inRes.data.content || []), ...(outRes.data.content || [])]);
        setPots(potRes.data.content || []);
        setCareItems([...(fertRes.data.content || []), ...(soilRes.data.content || [])]);
      } catch {
        // ignore
      }
    };
    load();
  }, []);

  const toggleItem = (item) => {
    setSelected((prev) =>
      prev.some((x) => x.id === item.id) ? prev.filter((x) => x.id !== item.id) : [...prev, item]
    );
  };

  const subtotal = selected.reduce((s, p) => s + Number(p.basePrice), 0);
  const discountRate = selected.length >= 6 && subtotal >= 2499 ? 0.2 : selected.length >= 4 && subtotal >= 1499 ? 0.15 : 0;
  const discountCode = discountRate === 0.2 ? 'JUNGLE20' : discountRate === 0.15 ? 'JUNGLE15' : null;
  const savings = Math.round(subtotal * discountRate);
  const finalTotal = subtotal - savings;

  const currentList = step === 1 ? plants : step === 2 ? pots : careItems;

  const handleCompleteBundle = async () => {
    if (selected.length === 0) return;
    setAdding(true);
    try {
      for (const item of selected) {
        await addToCart(item, item.variants?.[0] || null, 1, false);
      }
      if (discountCode) {
        try {
          await applyPromoCode(discountCode);
        } catch {
          // Optional if below threshold
        }
      }
      showToast(`Your ${selected.length}-item Indoor Jungle Box was added to your bag!`);
      setDrawerOpen(true);
    } finally {
      setAdding(false);
    }
  };

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
      <div className="card" style={{ padding: '28px 30px', marginBottom: 26, background: 'linear-gradient(125deg, var(--forest-deep) 0%, var(--forest) 100%)', color: '#fff', border: 'none' }}>
        <span className="eyebrow" style={{ color: '#F4B9A6' }}>Custom Bundle Builder</span>
        <h1 style={{ color: '#fff', fontSize: 'clamp(1.9rem, 3.6vw, 2.7rem)', marginTop: 6 }}>
          Build Your Indoor Jungle Box
        </h1>
        <p style={{ color: 'rgba(250,248,245,0.84)', marginTop: 6 }}>
          Pick plants, ceramic planters, and organic care blends to unlock automatic <strong>15% (4+ items / ₹1,499+)</strong> or <strong>20% (6+ items / ₹2,499+)</strong> bundle savings!
        </p>

        {/* Stepper */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 20 }}>
          {[
            { num: 1, title: '1. Pick 2–3 Plants' },
            { num: 2, title: '2. Pick Ceramic Pots' },
            { num: 3, title: '3. Pick Fertilizer & Soil' }
          ].map((s) => (
            <button
              key={s.num}
              type="button"
              onClick={() => setStep(s.num)}
              className="btn btn-sm"
              style={{
                background: step === s.num ? 'var(--terracotta)' : 'rgba(255,255,255,0.14)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.22)'
              }}
            >
              {s.title}
            </button>
          ))}
        </div>
      </div>

      <div className="checkout-grid" style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr', gap: 28, alignItems: 'start' }}>
        {/* Product Picker */}
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
            {currentList.map((item) => {
              const active = selected.some((x) => x.id === item.id);
              return (
                <div
                  key={item.id}
                  onClick={() => toggleItem(item)}
                  className="card"
                  style={{
                    cursor: 'pointer',
                    overflow: 'hidden',
                    border: active ? '2px solid var(--forest)' : '1px solid var(--border)',
                    background: active ? 'var(--sage-soft)' : '#fff'
                  }}
                >
                  <div style={{ position: 'relative', aspectRatio: '4 / 3', overflow: 'hidden' }}>
                    <BotanicalImage src={item.primaryImageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    {active && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 10,
                          right: 10,
                          width: 28,
                          height: 28,
                          borderRadius: '50%',
                          background: 'var(--forest)',
                          color: '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <Check size={15} />
                      </span>
                    )}
                  </div>
                  <div style={{ padding: 14 }}>
                    <div style={{ fontFamily: 'var(--font-serif)', fontWeight: 600, fontSize: '1.05rem' }}>{item.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{item.categoryName}</div>
                    <div style={{ fontWeight: 700, color: 'var(--forest)', marginTop: 6 }}>{formatINR(item.basePrice)}</div>
                  </div>
                </div>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 22 }}>
            <button type="button" className="btn btn-outline btn-sm" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft size={15} /> Previous Step
            </button>
            {step < 3 && (
              <button type="button" className="btn btn-primary btn-sm" onClick={() => setStep((s) => s + 1)}>
                Next Step <ArrowRight size={15} />
              </button>
            )}
          </div>
        </div>

        {/* Sticky Bundle Summary */}
        <aside className="card" style={{ padding: 24, position: 'sticky', top: 96 }}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 6 }}>Your Jungle Box ({selected.length} items)</h3>
          <p style={{ fontSize: '0.82rem', color: 'var(--ink-muted)', marginBottom: 16 }}>
            {discountRate === 0.2
              ? '20% Deluxe Jungle Box discount unlocked!'
              : discountRate === 0.15
              ? '15% Jungle Box discount unlocked! Add more to reach 20%.'
              : 'Select 4+ items (₹1,499+) for 15% off or 6+ items (₹2,499+) for 20% off.'}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 260, overflowY: 'auto', marginBottom: 16 }}>
            {selected.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.88rem' }}>Click any plant, pot, or care essential on the left to add it to your box.</p>
            ) : (
              selected.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.88rem' }}>
                  <span>{item.name}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong>{formatINR(item.basePrice)}</strong>
                    <button type="button" onClick={() => toggleItem(item)} style={{ border: 'none', background: 'none', color: 'var(--danger)', fontWeight: 700 }}>×</button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Items Subtotal</span>
              <span>{formatINR(subtotal)}</span>
            </div>
            {savings > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)', fontWeight: 600 }}>
                <span><Sparkles size={13} /> Bundle Savings ({discountCode})</span>
                <span>-{formatINR(savings)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.18rem', fontWeight: 700, color: 'var(--forest-deep)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>Box Total</span>
              <span>{formatINR(finalTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 18 }}
            disabled={adding || selected.length === 0}
            onClick={handleCompleteBundle}
          >
            <ShoppingBag size={16} />
            {adding ? 'Packing Box...' : 'Add Custom Box to Bag'}
          </button>
        </aside>
      </div>
    </div>
  );
}
