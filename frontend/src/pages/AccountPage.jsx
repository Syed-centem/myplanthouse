import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Package,
  Heart,
  MapPin,
  User,
  LogOut,
  Trash2,
  Check,
  ShoppingBag,
  ShieldAlert,
  Plus,
  Printer,
  Sparkles,
  RefreshCw,
  Coins,
  Copy,
  RotateCcw
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import BotanicalImage from '../components/common/BotanicalImage';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, formatLabel } from '../utils/format';

const TRACKER_FLOW = ['PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

export default function AccountPage() {
  const { user, isAuthenticated, authLoading, logout, refreshProfile, clearSessionLocally } = useAuth();
  const { wishlistItems, toggleWishlist, addToCart, setDrawerOpen } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get('tab') || 'orders';
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [loyalty, setLoyalty] = useState({ leafPoints: 0, referralCode: '', transactions: [] });
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const [showAddAddress, setShowAddAddress] = useState(false);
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

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate('/auth', { state: { from: '/account' } });
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!user) return;
    setProfileForm({ fullName: user.fullName || '', phone: user.phone || '' });
    api.get('/orders').then((r) => setOrders(r.data)).catch(() => {});
    api.get('/addresses').then((r) => setAddresses(r.data)).catch(() => {});
    api.get('/subscriptions').then((r) => setSubscriptions(r.data)).catch(() => {});
    api.get('/loyalty').then((r) => setLoyalty(r.data)).catch(() => {});
  }, [user]);

  const setTab = (tab) => setSearchParams({ tab });

  const handleBuyAgain = async (order) => {
    for (const item of order.items || []) {
      await addToCart(
        {
          id: item.productId,
          name: item.productName,
          primaryImageUrl: item.imageUrl,
          basePrice: item.unitPrice,
          stockQuantity: 20
        },
        null,
        item.quantity,
        false
      );
    }
    showToast(`Added ${order.items?.length || 1} item(s) from ${order.orderNumber} back to your bag!`);
    setDrawerOpen(true);
  };

  const handleSubscriptionAction = async (id, action) => {
    try {
      const { data } = await api.patch(`/subscriptions/${id}`, { action });
      setSubscriptions((prev) => prev.map((s) => (s.id === id ? data : s)));
      showToast(`Subscription updated (${formatLabel(action)}).`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCancelOrder = async (orderNumber) => {
    try {
      const { data } = await api.post(`/orders/${orderNumber}/cancel`, { reason: 'Cancelled via customer account' });
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? data : o)));
      showToast('Order cancelled and stock restored.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleReturnOrder = async (orderNumber) => {
    try {
      const { data } = await api.post(`/orders/${orderNumber}/return`, { reason: 'Live-arrival quality review requested' });
      setOrders((prev) => prev.map((o) => (o.orderNumber === orderNumber ? data : o)));
      showToast('Return request submitted.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/addresses', newAddress);
      setAddresses((prev) => [data, ...prev]);
      setShowAddAddress(false);
      setNewAddress({ recipientName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', label: 'Home', defaultAddress: true });
      showToast('Delivery address saved.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/addresses/${id}`);
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      await api.put('/auth/me', profileForm);
      await refreshProfile();
      showToast('Profile updated.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteAccount = async () => {
    try {
      await api.delete('/auth/me');
      clearSessionLocally();
      showToast('Your account and personal data have been permanently deleted.', 'info');
      navigate('/');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (!user) return null;

  const initials = (user.fullName || 'M').split(' ').map((p) => p[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
      {/* Member Conservatory Header Banner */}
      <div
        className="card"
        style={{
          padding: '28px 30px',
          marginBottom: 26,
          background: 'linear-gradient(125deg, var(--forest-deep) 0%, var(--forest) 65%, #2D6A4F 100%)',
          color: '#fff',
          border: 'none',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 20
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'rgba(244, 185, 166, 0.22)',
              border: '2px solid #F4B9A6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-serif)',
              fontSize: '1.5rem',
              fontWeight: 700,
              color: '#F4B9A6'
            }}
          >
            {initials}
          </div>
          <div>
            <span className="badge" style={{ background: 'rgba(255,255,255,0.16)', color: '#F4B9A6', marginBottom: 6 }}>
              <Sparkles size={11} /> Botanical Conservatory Member
            </span>
            <h1 style={{ color: '#fff', fontSize: 'clamp(1.65rem, 3vw, 2.3rem)' }}>Welcome back, {user.fullName}</h1>
            <p style={{ color: 'rgba(250,248,245,0.78)', fontSize: '0.9rem' }}>{user.email}</p>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 700, color: '#F4B9A6' }}>{loyalty.leafPoints ?? user.leafPoints ?? 0}</div>
            <div style={{ fontSize: '0.76rem', color: 'rgba(250,248,245,0.75)' }}>LeafPoints</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 700 }}>{orders.length}</div>
            <div style={{ fontSize: '0.76rem', color: 'rgba(250,248,245,0.75)' }}>Orders</div>
          </div>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.45rem', fontWeight: 700 }}>{subscriptions.length}</div>
            <div style={{ fontSize: '0.76rem', color: 'rgba(250,248,245,0.75)' }}>Auto-Ships</div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.14)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)' }}
            onClick={async () => {
              await logout();
              navigate('/');
            }}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 26 }}>
        <button type="button" className={activeTab === 'orders' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('orders')}>
          <Package size={15} /> Orders ({orders.length})
        </button>
        <button type="button" className={activeTab === 'subscriptions' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('subscriptions')}>
          <RefreshCw size={15} /> Subscribe & Save ({subscriptions.length})
        </button>
        <button type="button" className={activeTab === 'loyalty' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('loyalty')}>
          <Coins size={15} /> LeafPoints & Referrals
        </button>
        <button type="button" className={activeTab === 'wishlist' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('wishlist')}>
          <Heart size={15} /> Wishlist ({wishlistItems.length})
        </button>
        <button type="button" className={activeTab === 'addresses' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('addresses')}>
          <MapPin size={15} /> Addresses ({addresses.length})
        </button>
        <button type="button" className={activeTab === 'profile' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setTab('profile')}>
          <User size={15} /> Profile & Privacy
        </button>
      </div>

      {/* Orders Tab */}
      {activeTab === 'orders' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {orders.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <Package size={40} color="var(--forest)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '1.4rem' }}>No botanical crates ordered yet</h3>
              <p style={{ color: 'var(--ink-muted)', margin: '8px 0 20px' }}>Your live-plant deliveries and tracking timelines will appear here.</p>
              <Link to="/shop" className="btn btn-primary">Explore Collection</Link>
            </div>
          ) : (
            orders.map((order) => {
              const stepIdx = TRACKER_FLOW.indexOf(order.status);
              const canCancel = ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PACKED'].includes(order.status);
              const canReturn = order.status === 'DELIVERED';

              return (
                <div key={order.id} className="card" style={{ padding: 24 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--forest-deep)' }}>{order.orderNumber}</div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                        Placed {formatDate(order.createdAt)} · {order.paymentMethod} ({order.paymentStatus})
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className={order.status === 'CANCELLED' ? 'badge badge-danger' : 'badge badge-sage'}>
                        {formatLabel(order.status)}
                      </span>
                      <strong style={{ fontSize: '1.12rem', color: 'var(--forest)' }}>{formatINR(order.totalAmount)}</strong>
                    </div>
                  </div>

                  {stepIdx >= 0 && (
                    <div className="tracker-steps">
                      {TRACKER_FLOW.map((step, i) => {
                        const done = i <= stepIdx;
                        return (
                          <div key={step} className={`tracker-step ${done ? 'done' : ''}`}>
                            <div className="tracker-dot">{done ? <Check size={14} /> : i + 1}</div>
                            <span>{formatLabel(step)}</span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {order.trackingNotes && (
                    <div style={{ marginTop: 14, fontSize: '0.86rem', color: 'var(--ink-muted)', background: 'var(--sage-soft)', padding: '10px 14px', borderRadius: 10 }}>
                      {order.trackingNotes}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 16 }}>
                    {order.items.map((item) => (
                      <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <div style={{ width: 52, height: 60, borderRadius: 8, overflow: 'hidden' }}>
                            <BotanicalImage src={item.imageUrl} alt={item.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          </div>
                          <div>
                            <div style={{ fontWeight: 600 }}>{item.productName} × {item.quantity}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>{item.variantLabel}</div>
                          </div>
                        </div>
                        <span style={{ fontWeight: 600 }}>{formatINR(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 10, marginTop: 16, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                    <button type="button" className="btn btn-primary btn-sm no-print" onClick={() => handleBuyAgain(order)}>
                      <RotateCcw size={14} /> Buy Again
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm no-print" onClick={() => window.print()}>
                      <Printer size={14} /> Print Receipt
                    </button>
                    {canCancel && (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleCancelOrder(order.orderNumber)}>
                        Cancel Order
                      </button>
                    )}
                    {canReturn && (
                      <button type="button" className="btn btn-outline btn-sm" onClick={() => handleReturnOrder(order.orderNumber)}>
                        Request Return
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Subscribe & Save Tab */}
      {activeTab === 'subscriptions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {subscriptions.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <RefreshCw size={40} color="var(--forest)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '1.4rem' }}>No active Auto-Replenish plans</h3>
              <p style={{ color: 'var(--ink-muted)', margin: '8px 0 20px' }}>
                Select <strong>Subscribe & Save 15%</strong> on any fertilizer, potting soil, or care kit to automate deliveries every 30–90 days.
              </p>
              <Link to="/shop?category=fertilizers" className="btn btn-primary">Explore Fertilizers & Soil</Link>
            </div>
          ) : (
            subscriptions.map((sub) => (
              <div key={sub.id} className="card" style={{ padding: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
                <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <div style={{ width: 64, height: 74, borderRadius: 10, overflow: 'hidden' }}>
                    <BotanicalImage src={sub.primaryImageUrl} alt={sub.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div>
                    <Link to={`/product/${sub.productSlug}`} style={{ fontFamily: 'var(--font-serif)', fontSize: '1.15rem', fontWeight: 600 }}>{sub.productName}</Link>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                      Qty {sub.quantity} · Every {sub.intervalDays} days · {formatINR(sub.discountedUnitPrice)} (15% off)
                    </div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--forest)', fontWeight: 600, marginTop: 4 }}>
                      Next Delivery: {sub.nextDeliveryDate} · <span className="badge badge-sage">{sub.status}</span>
                    </div>
                  </div>
                </div>

                {sub.status !== 'CANCELLED' && (
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {sub.status === 'ACTIVE' ? (
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleSubscriptionAction(sub.id, 'PAUSE')}>Pause</button>
                    ) : (
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => handleSubscriptionAction(sub.id, 'RESUME')}>Resume</button>
                    )}
                    <button type="button" className="btn btn-outline btn-sm" onClick={() => handleSubscriptionAction(sub.id, 'SKIP')}>Skip Next</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleSubscriptionAction(sub.id, 'CANCEL')}>Cancel</button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* LeafPoints & Referrals Tab */}
      {activeTab === 'loyalty' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          <div className="card" style={{ padding: 26 }}>
            <span className="eyebrow">Loyalty Wallet</span>
            <h2 style={{ fontSize: '2.2rem', color: 'var(--forest)', marginTop: 6 }}>{loyalty.leafPoints} LeafPoints</h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginTop: 6 }}>
              Worth <strong>{formatINR(loyalty.leafPoints)}</strong> in checkout rewards! Earn 1 LeafPoint per ₹20 spent and +50 points per verified review.
            </p>

            <div style={{ marginTop: 22, padding: 16, borderRadius: 12, background: 'var(--sage-soft)', border: '1px solid #C4D7CB' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--forest)' }}>YOUR REFERRAL CODE (+150 PTS PER FRIEND)</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 }}>
                <strong style={{ fontSize: '1.2rem', letterSpacing: '0.06em' }}>{loyalty.referralCode || user.referralCode || 'LEAF-MEMBER'}</strong>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    navigator.clipboard?.writeText(loyalty.referralCode || user.referralCode || '');
                    showToast('Referral code copied to clipboard!');
                  }}
                >
                  <Copy size={14} /> Copy
                </button>
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 26 }}>
            <h3 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Points Activity Ledger</h3>
            {loyalty.transactions?.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem' }}>Your earned and redeemed LeafPoints history will appear here after orders and reviews.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {loyalty.transactions.map((tx) => (
                  <div key={tx.id} style={{ display: 'flex', justifyContent: 'space-between', paddingBottom: 8, borderBottom: '1px solid var(--border)', fontSize: '0.88rem' }}>
                    <div>
                      <div style={{ fontWeight: 600 }}>{tx.reason}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{formatDate(tx.createdAt)}</div>
                    </div>
                    <strong style={{ color: tx.pointsDelta >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                      {tx.pointsDelta >= 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} pts
                    </strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Wishlist Tab */}
      {activeTab === 'wishlist' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 20 }}>
          {wishlistItems.length === 0 ? (
            <div className="card" style={{ padding: 48, gridColumn: '1 / -1', textAlign: 'center' }}>
              <Heart size={40} color="var(--terracotta)" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '1.4rem' }}>Your botanical wishlist is empty</h3>
              <p style={{ color: 'var(--ink-muted)', margin: '8px 0 18px' }}>Tap the heart icon on any specimen to save it for later.</p>
              <Link to="/shop" className="btn btn-primary">Browse Plants</Link>
            </div>
          ) : (
            wishlistItems.map((w) => (
              <div key={w.id} className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
                <Link to={`/product/${w.slug}`} style={{ aspectRatio: '4 / 4', overflow: 'hidden' }}>
                  <BotanicalImage src={w.primaryImageUrl} alt={w.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </Link>
                <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                  <Link to={`/product/${w.slug}`} style={{ fontFamily: 'var(--font-serif)', fontSize: '1.14rem', fontWeight: 600 }}>{w.name}</Link>
                  <div style={{ fontWeight: 700, color: 'var(--forest)' }}>{formatINR(w.basePrice)}</div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => addToCart({ id: w.productId, slug: w.slug, name: w.name, primaryImageUrl: w.primaryImageUrl, basePrice: w.basePrice, stockQuantity: w.stockQuantity }, null, 1, true)}
                    >
                      <ShoppingBag size={14} /> Add to Bag
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => toggleWishlist(w.productId)}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {activeTab === 'addresses' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.45rem' }}>Saved Delivery Addresses</h2>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddAddress(!showAddAddress)}>
              <Plus size={15} /> {showAddAddress ? 'Cancel' : 'Add New Address'}
            </button>
          </div>

          {showAddAddress && (
            <form onSubmit={handleCreateAddress} className="card" style={{ padding: 22, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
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

          {addresses.length === 0 ? (
            <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--ink-muted)' }}>
              No saved addresses yet. Add one above for faster checkout.
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 18 }}>
              {addresses.map((a) => (
                <div key={a.id} className="card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                    <strong>{a.recipientName}</strong>
                    <span className="badge badge-sage">{a.label}</span>
                  </div>
                  <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)' }}>
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}<br />
                    {a.city}, {a.state} - {a.pincode}<br />
                    {a.phone}
                  </p>
                  <button type="button" className="btn btn-ghost btn-sm" style={{ marginTop: 14 }} onClick={() => handleDeleteAddress(a.id)}>
                    <Trash2 size={14} /> Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Profile & Privacy Tab */}
      {activeTab === 'profile' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          <form onSubmit={handleUpdateProfile} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <h3 style={{ fontSize: '1.3rem' }}>Personal Details</h3>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Full Name</label>
              <input className="input" required value={profileForm.fullName} onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Phone</label>
              <input className="input" value={profileForm.phone} onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Save Changes</button>
          </form>

          <div className="card" style={{ padding: 24, borderColor: '#F3C7C3', background: '#FFFDFD' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--danger)', fontWeight: 700, marginBottom: 8 }}>
              <ShieldAlert size={18} /> Data Privacy & Account Deletion
            </div>
            <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', marginBottom: 18 }}>
              Permanently erase your personal profile, saved addresses, wishlist, cart, and active refresh tokens in compliance with data privacy standards.
            </p>
            {!confirmDelete ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setConfirmDelete(true)}>
                Delete My Account & Data
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleDeleteAccount}>
                  Confirm Permanent Deletion
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setConfirmDelete(false)}>
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
