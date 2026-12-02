import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  MapPin,
  Truck,
  CreditCard,
  Banknote,
  CheckCircle2,
  Printer,
  Plus,
  ShieldCheck,
  Tag
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR } from '../utils/format';

export default function CheckoutPage() {
  const { user, isAuthenticated, authLoading } = useAuth();
  const { cart, appliedCoupon, applyPromoCode, clearCoupon, refreshCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipientName: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    pincode: '',
    label: 'Home',
    defaultAddress: true
  });

  const [deliveryMethod, setDeliveryMethod] = useState('STANDARD');
  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [promoInput, setPromoInput] = useState('');
  const [placing, setPlacing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth', { state: { from: '/checkout' } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    api.get('/addresses').then((res) => {
      setAddresses(res.data);
      if (res.data.length > 0) {
        setSelectedAddressId(res.data[0].id);
      } else {
        setShowNewAddress(true);
      }
    }).catch(() => {});
  }, [isAuthenticated]);

  const baseShipping =
    deliveryMethod === 'EXPRESS'
      ? 199
      : Number(cart.subtotal) >= 999
      ? 0
      : 99;

  const shippingAmount = appliedCoupon?.freeShipping ? 0 : baseShipping;
  const discountAmount = Number(appliedCoupon?.discountAmount || 0);
  const grandTotal = Math.max(0, Number(cart.subtotal) - discountAmount) + shippingAmount;

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/addresses', newAddress);
      setAddresses((prev) => [data, ...prev]);
      setSelectedAddressId(data.id);
      setShowNewAddress(false);
      setNewAddress({
        recipientName: '',
        phone: '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        pincode: '',
        label: 'Home',
        defaultAddress: true
      });
      showToast('Delivery address saved.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!promoInput.trim()) return;
    try {
      const res = await applyPromoCode(promoInput.trim(), deliveryMethod);
      showToast(`Code ${res.code} applied!`);
      setPromoInput('');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please select or add a delivery address.', 'error');
      return;
    }
    if (cart.items.length === 0) {
      showToast('Your botanical bag is empty.', 'error');
      return;
    }

    setPlacing(true);
    const itemsPayload = cart.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId || null,
      quantity: i.quantity
    }));

    try {
      if (paymentMethod === 'COD') {
        const { data } = await api.post('/orders', {
          addressId: selectedAddressId,
          paymentMethod: 'COD',
          deliveryMethod,
          couponCode: appliedCoupon?.code || null,
          items: itemsPayload
        });
        setConfirmedOrder(data);
        clearCoupon();
        await refreshCart();
        showToast('Order placed successfully!');
      } else {
        const { data: rzpData } = await api.post('/payments/create-order', {
          addressId: selectedAddressId,
          deliveryMethod,
          couponCode: appliedCoupon?.code || null,
          items: itemsPayload
        });

        if (!window.Razorpay) {
          showToast('Razorpay SDK failed to load. Please check your connection or use Cash on Delivery.', 'error');
          setPlacing(false);
          return;
        }

        const options = {
          key: rzpData.keyId,
          amount: rzpData.amountPaise,
          currency: rzpData.currency,
          name: 'MyPlantHouse Botanical Atelier',
          description: `Order ${rzpData.orderNumber}`,
          order_id: rzpData.razorpayOrderId,
          prefill: {
            name: user?.fullName || '',
            email: user?.email || '',
            contact: user?.phone || ''
          },
          theme: { color: '#1B4332' },
          handler: async (response) => {
            try {
              const { data: verified } = await api.post('/payments/verify', {
                orderNumber: rzpData.orderNumber,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature
              });
              setConfirmedOrder(verified);
              clearCoupon();
              await refreshCart();
              showToast('Payment verified & order confirmed!');
            } catch (err) {
              showToast(extractErrorMessage(err), 'error');
            } finally {
              setPlacing(false);
            }
          },
          modal: {
            ondismiss: () => {
              setPlacing(false);
              showToast('Payment cancelled. You can retry or choose Cash on Delivery.', 'info');
            }
          }
        };

        const rzp = new window.Razorpay(options);
        rzp.open();
        return;
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setPlacing(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="container" style={{ padding: '48px 24px', maxWidth: 760 }}>
        <div className="card" style={{ padding: 36 }}>
          <div style={{ textAlign: 'center', marginBottom: 28 }}>
            <CheckCircle2 size={52} color="var(--success)" style={{ margin: '0 auto 12px' }} />
            <span className="eyebrow">Botanical Invoice & Confirmation</span>
            <h1 style={{ fontSize: '2.2rem', marginTop: 6 }}>Thank you for growing with us</h1>
            <p style={{ color: 'var(--ink-muted)', marginTop: 6 }}>
              Order <strong>{confirmedOrder.orderNumber}</strong> · Placed on {formatDate(confirmedOrder.createdAt)}
            </p>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18, padding: 18, background: 'var(--cream)', borderRadius: 12, marginBottom: 24 }}>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)' }}>SHIPPING TO</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>{confirmedOrder.shippingName}</div>
              <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>{confirmedOrder.shippingAddress}</div>
              <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>{confirmedOrder.shippingPhone}</div>
            </div>
            <div>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--ink-muted)' }}>PAYMENT & DISPATCH</div>
              <div style={{ fontWeight: 700, marginTop: 4 }}>
                {confirmedOrder.paymentMethod} · {confirmedOrder.paymentStatus}
              </div>
              <div style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>Status: {confirmedOrder.status}</div>
              {confirmedOrder.razorpayPaymentId && (
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Txn: {confirmedOrder.razorpayPaymentId}</div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 24 }}>
            {confirmedOrder.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                <div>
                  <div style={{ fontWeight: 700 }}>{item.productName} × {item.quantity}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{item.variantLabel}</div>
                </div>
                <div style={{ fontWeight: 700 }}>{formatINR(item.lineTotal)}</div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320, marginLeft: 'auto', marginBottom: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>{formatINR(confirmedOrder.subtotal)}</span></div>
            {Number(confirmedOrder.discountAmount) > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>Discount ({confirmedOrder.couponCode})</span>
                <span>-{formatINR(confirmedOrder.discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Shipping</span><span>{Number(confirmedOrder.shippingAmount) === 0 ? 'Complimentary' : formatINR(confirmedOrder.shippingAmount)}</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.15rem', fontWeight: 700, color: 'var(--forest)', paddingTop: 8, borderTop: '1px solid var(--border)' }}>
              <span>Total</span><span>{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>

          <div className="no-print" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, justifyContent: 'center' }}>
            <button type="button" className="btn btn-outline" onClick={() => window.print()}>
              <Printer size={16} /> Print Invoice
            </button>
            <Link to="/account" className="btn btn-primary">Track Order in Account</Link>
            <Link to="/shop" className="btn btn-ghost">Continue Shopping</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <div style={{ marginBottom: 28 }}>
        <span className="eyebrow">Secure Botanical Checkout</span>
        <h1 style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.5rem)', marginTop: 6 }}>Complete Your Order</h1>
      </div>

      <div className="checkout-grid" style={{ display: 'grid', gridTemplateColumns: '1.35fr 0.9fr', gap: 30, alignItems: 'start' }}>
        {/* Left Steps */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          {/* Step 1: Address Book */}
          <section className="card" style={{ padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 10 }}>
                <MapPin size={20} color="var(--terracotta)" /> 1. Delivery Address
              </h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowNewAddress(!showNewAddress)}>
                <Plus size={15} /> {showNewAddress ? 'Cancel' : 'Add Address'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 12, marginBottom: showNewAddress ? 20 : 0 }}>
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      style={{
                        padding: 14,
                        borderRadius: 12,
                        border: selected ? '2px solid var(--forest)' : '1px solid var(--border)',
                        background: selected ? 'var(--sage)' : 'var(--white)',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong>{addr.recipientName}</strong>
                        <span className="badge badge-cream">{addr.label}</span>
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        {addr.line1}, {addr.city}, {addr.state} - {addr.pincode}
                      </div>
                      <div style={{ fontSize: '0.82rem', marginTop: 4 }}>{addr.phone}</div>
                    </button>
                  );
                })}
              </div>
            )}

            {showNewAddress && (
              <form onSubmit={handleSaveAddress} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginTop: 10 }}>
                <input className="input" required placeholder="Recipient Name" value={newAddress.recipientName} onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })} />
                <input className="input" required placeholder="Phone (+91...)" value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
                <input className="input" style={{ gridColumn: '1 / -1' }} required placeholder="Street Address / Apartment" value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} />
                <input className="input" placeholder="Landmark (Optional)" value={newAddress.line2} onChange={(e) => setNewAddress({ ...newAddress, line2: e.target.value })} />
                <input className="input" required placeholder="6-Digit Pincode" maxLength={6} value={newAddress.pincode} onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value.replace(/\D/g, '') })} />
                <input className="input" required placeholder="City" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
                <input className="input" required placeholder="State" value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} />
                <button type="submit" className="btn btn-primary" style={{ gridColumn: '1 / -1' }}>Save Delivery Address</button>
              </form>
            )}
          </section>

          {/* Step 2: Delivery Method */}
          <section className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <Truck size={20} color="var(--forest)" /> 2. Eco-Crate Delivery Method
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <button
                type="button"
                onClick={() => setDeliveryMethod('STANDARD')}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: deliveryMethod === 'STANDARD' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: deliveryMethod === 'STANDARD' ? 'var(--sage)' : 'var(--white)',
                  textAlign: 'left'
                }}
              >
                <div style={{ fontWeight: 700 }}>Standard Eco-Crate</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>3–5 days · {Number(cart.subtotal) >= 999 ? 'Free' : '₹99'}</div>
              </button>
              <button
                type="button"
                onClick={() => setDeliveryMethod('EXPRESS')}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: deliveryMethod === 'EXPRESS' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: deliveryMethod === 'EXPRESS' ? 'var(--sage)' : 'var(--white)',
                  textAlign: 'left'
                }}
              >
                <div style={{ fontWeight: 700 }}>Express Climate Transit</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>1–2 days priority · ₹199</div>
              </button>
            </div>
          </section>

          {/* Step 3: Payment Method */}
          <section className="card" style={{ padding: 24 }}>
            <h2 style={{ fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <CreditCard size={20} color="var(--terracotta)" /> 3. Payment Method
            </h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <button
                type="button"
                onClick={() => setPaymentMethod('RAZORPAY')}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: paymentMethod === 'RAZORPAY' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: paymentMethod === 'RAZORPAY' ? 'var(--sage)' : 'var(--white)',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <CreditCard size={16} /> Razorpay (UPI / Cards)
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>Instant HMAC-verified checkout</div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('COD')}
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: paymentMethod === 'COD' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: paymentMethod === 'COD' ? 'var(--sage)' : 'var(--white)',
                  textAlign: 'left'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700 }}>
                  <Banknote size={16} /> Cash on Delivery
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', marginTop: 4 }}>Pay at doorstep upon live arrival</div>
              </button>
            </div>
          </section>
        </div>

        {/* Right Summary */}
        <aside className="card" style={{ padding: 24, position: 'sticky', top: 96 }}>
          <h3 style={{ fontSize: '1.3rem', marginBottom: 16 }}>Order Summary ({cart.totalItems})</h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 240, overflowY: 'auto', marginBottom: 16 }}>
            {cart.items.map((item) => (
              <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', gap: 10 }}>
                <span>{item.productName} × {item.quantity}</span>
                <strong>{formatINR(item.lineTotal)}</strong>
              </div>
            ))}
          </div>

          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Tag size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
              <input
                className="input"
                style={{ paddingLeft: 32, fontSize: '0.86rem' }}
                placeholder="GREEN20 / PLANT100"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-outline btn-sm">Apply</button>
          </form>

          {appliedCoupon && (
            <div style={{ fontSize: '0.82rem', background: 'var(--sage)', padding: '8px 12px', borderRadius: 8, display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
              <span>Code <strong>{appliedCoupon.code}</strong> active</span>
              <button type="button" onClick={clearCoupon} style={{ border: 'none', background: 'none', fontWeight: 700, color: 'var(--forest)' }}>Remove</button>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Subtotal</span>
              <span>{formatINR(cart.subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                <span>Promo Savings</span>
                <span>-{formatINR(discountAmount)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'var(--ink-muted)' }}>Eco-Crate Shipping</span>
              <span>{shippingAmount === 0 ? 'Complimentary' : formatINR(shippingAmount)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.2rem', fontWeight: 700, color: 'var(--forest-deep)', marginTop: 8, paddingTop: 10, borderTop: '1px solid var(--border)' }}>
              <span>Total</span>
              <span>{formatINR(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 20 }}
            disabled={placing || cart.items.length === 0}
            onClick={handlePlaceOrder}
          >
            {placing ? 'Processing...' : paymentMethod === 'RAZORPAY' ? `Pay ${formatINR(grandTotal)} via Razorpay` : `Place COD Order (${formatINR(grandTotal)})`}
          </button>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 12 }}>
            <ShieldCheck size={14} color="var(--forest)" /> Totals verified strictly on MyPlantHouse servers
          </div>
        </aside>
      </div>
    </div>
  );
}
