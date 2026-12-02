import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Package,
  AlertTriangle,
  Users,
  Plus,
  Edit3,
  Trash2,
  Tag,
  Sparkles,
  RefreshCw,
  MessageCircleQuestion
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, formatLabel } from '../utils/format';

const EMPTY_PRODUCT = {
  categoryId: 1,
  name: '',
  slug: '',
  botanicalName: '',
  shortDescription: '',
  description: '',
  basePrice: 599,
  compareAtPrice: 749,
  stockQuantity: 25,
  sunlight: 'BRIGHT_INDIRECT',
  watering: 'WEEKLY',
  petFriendly: false,
  airPurifying: true,
  plantSize: 'MEDIUM',
  careLevel: 'BEGINNER',
  humidity: '50% - 65%',
  temperatureRange: '18°C - 28°C',
  soilType: 'Organic Blend',
  featured: false,
  bestseller: false,
  active: true,
  primaryImageUrl: 'https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=900&q=80'
};

export default function AdminDashboardPage() {
  const { isAdmin, authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState('overview');
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [orders, setOrders] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [subsLoyalty, setSubsLoyalty] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [answerDrafts, setAnswerDrafts] = useState({});

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [generatingCopy, setGeneratingCopy] = useState(false);

  const [couponForm, setCouponForm] = useState({
    code: '',
    description: '',
    discountType: 'PERCENTAGE',
    discountValue: 15,
    minOrderAmount: 499,
    maxDiscountAmount: 500,
    active: true,
    usageLimit: 500
  });

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      navigate('/');
    }
  }, [authLoading, isAdmin, navigate]);

  const loadAll = async () => {
    try {
      const [anaRes, prodRes, catRes, ordRes, cpnRes, subRes, qRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/products', { params: { page: 0, size: 80 } }),
        api.get('/categories'),
        api.get('/admin/orders', { params: { page: 0, size: 30 } }),
        api.get('/admin/coupons'),
        api.get('/admin/subscriptions-loyalty'),
        api.get('/admin/questions')
      ]);
      setAnalytics(anaRes.data);
      setProducts(prodRes.data.content || []);
      setCategories(catRes.data || []);
      setOrders(ordRes.data.content || []);
      setCoupons(cpnRes.data || []);
      setSubsLoyalty(subRes.data);
      setQuestions(qRes.data || []);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin]);

  const openNewProduct = () => {
    setEditingId(null);
    setProductForm(EMPTY_PRODUCT);
    setProductModalOpen(true);
  };

  const openEditProduct = (p) => {
    setEditingId(p.id);
    const cat = categories.find((c) => c.slug === p.categorySlug);
    setProductForm({
      categoryId: cat?.id || 1,
      name: p.name,
      slug: p.slug,
      botanicalName: p.botanicalName || '',
      shortDescription: p.shortDescription,
      description: p.shortDescription,
      basePrice: p.basePrice,
      compareAtPrice: p.compareAtPrice || '',
      stockQuantity: p.stockQuantity,
      sunlight: p.sunlight,
      watering: p.watering,
      petFriendly: p.petFriendly,
      airPurifying: p.airPurifying,
      plantSize: p.plantSize,
      careLevel: p.careLevel,
      humidity: '50% - 65%',
      temperatureRange: '18°C - 28°C',
      soilType: 'Organic Blend',
      featured: p.featured,
      bestseller: p.bestseller,
      active: p.active,
      primaryImageUrl: p.primaryImageUrl
    });
    setProductModalOpen(true);
  };

  const handleGenerateAiCopy = async () => {
    if (!productForm.name.trim()) {
      showToast('Enter a product name first so AI can write botanical copy.', 'info');
      return;
    }
    setGeneratingCopy(true);
    try {
      const cat = categories.find((c) => Number(c.id) === Number(productForm.categoryId));
      const { data } = await api.post('/admin/ai/generate-copy', {
        name: productForm.name,
        botanicalName: productForm.botanicalName,
        categoryName: cat?.name || 'Indoor Plants',
        sunlight: productForm.sunlight,
        careLevel: productForm.careLevel,
        petFriendly: productForm.petFriendly
      });
      setProductForm((prev) => ({
        ...prev,
        shortDescription: data.shortDescription,
        description: data.description,
        humidity: data.humidity,
        temperatureRange: data.temperatureRange,
        soilType: data.soilType
      }));
      showToast(`Botanical copy generated via ${data.engine}!`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setGeneratingCopy(false);
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...productForm,
        categoryId: Number(productForm.categoryId),
        basePrice: Number(productForm.basePrice),
        compareAtPrice: productForm.compareAtPrice ? Number(productForm.compareAtPrice) : null,
        stockQuantity: Number(productForm.stockQuantity)
      };
      if (editingId) {
        await api.put(`/admin/products/${editingId}`, payload);
        showToast('Product updated.');
      } else {
        await api.post('/admin/products', payload);
        showToast('New botanical product created.');
      }
      setProductModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleRestock = async (id) => {
    try {
      await api.patch(`/admin/products/${id}/restock`, { addQuantity: 25 });
      showToast('Restocked +25 units & cleared pending stock alerts!');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleArchiveProduct = async (id) => {
    try {
      await api.delete(`/admin/products/${id}`);
      showToast('Product archived.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleUpdateOrderStatus = async (orderNumber, status) => {
    try {
      await api.patch(`/admin/orders/${orderNumber}/status`, { status });
      showToast(`Order ${orderNumber} updated to ${formatLabel(status)}.`);
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/coupons', {
        ...couponForm,
        discountValue: Number(couponForm.discountValue),
        minOrderAmount: Number(couponForm.minOrderAmount),
        maxDiscountAmount: couponForm.maxDiscountAmount ? Number(couponForm.maxDiscountAmount) : null,
        usageLimit: couponForm.usageLimit ? Number(couponForm.usageLimit) : null
      });
      showToast('Promo code created.');
      setCouponForm({ ...couponForm, code: '', description: '' });
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      await api.delete(`/admin/coupons/${id}`);
      showToast('Coupon removed.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleAnswerQuestion = async (id) => {
    const answer = (answerDrafts[id] || '').trim();
    if (!answer) return;
    try {
      await api.patch(`/admin/questions/${id}/answer`, { answer });
      showToast('Answer published on product page.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteQuestion = async (id) => {
    try {
      await api.delete(`/admin/questions/${id}`);
      showToast('Question removed.');
      loadAll();
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  if (!isAdmin) return null;

  const lowStockProducts = products.filter((p) => p.active && p.stockQuantity < 15);

  return (
    <div className="container" style={{ paddingTop: 36, paddingBottom: 64 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 28 }}>
        <div>
          <span className="eyebrow">Curator Control Room</span>
          <h1 style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.6rem)', marginTop: 6 }}>MyPlantHouse Admin</h1>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={openNewProduct}>
          <Plus size={16} /> Add Botanical Product
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 26 }}>
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'products', label: `Products & Restock (${products.length})` },
          { key: 'orders', label: 'Orders' },
          { key: 'coupons', label: 'Coupons' },
          { key: 'subscriptions', label: 'Subscriptions & Loyalty' },
          { key: 'questions', label: `Q&A Moderation (${questions.length})` }
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            className={tab === t.key ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
            onClick={() => setTab(t.key)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 18 }}>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                <span>Paid Revenue</span> <TrendingUp size={17} color="var(--forest)" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--forest)', marginTop: 8 }}>{formatINR(analytics.totalRevenue)}</div>
            </div>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                <span>Total Orders</span> <Package size={17} color="var(--terracotta)" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--forest)', marginTop: 8 }}>{analytics.totalOrders}</div>
            </div>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                <span>Low Stock Alerts</span> <AlertTriangle size={17} color="var(--warning)" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--terracotta)', marginTop: 8 }}>{analytics.lowStockCount}</div>
            </div>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--ink-muted)', fontSize: '0.84rem' }}>
                <span>Active Members</span> <Users size={17} color="var(--accent)" />
              </div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--forest)', marginTop: 8 }}>{analytics.totalCustomers}</div>
            </div>
          </div>

          {lowStockProducts.length > 0 && (
            <div className="card" style={{ padding: 22, borderColor: '#EBC2B4', background: '#FFFDFB' }}>
              <h3 style={{ fontSize: '1.2rem', marginBottom: 12, color: 'var(--terracotta-dark)' }}>Low-Stock Restock Alerts ({lowStockProducts.length})</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                {lowStockProducts.map((p) => (
                  <div key={p.id} className="card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{p.name} ({p.stockQuantity} left)</span>
                    <button type="button" className="btn btn-primary btn-sm" onClick={() => handleRestock(p.id)}>+25 Restock</button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Recent Orders</h3>
            {analytics.recentOrders.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No orders placed yet.</p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                      <th style={{ padding: '10px 8px' }}>Order #</th>
                      <th style={{ padding: '10px 8px' }}>Customer</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Total</th>
                      <th style={{ padding: '10px 8px' }}>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.recentOrders.map((o) => (
                      <tr key={o.id} style={{ borderBottom: '1px solid var(--border)' }}>
                        <td style={{ padding: '10px 8px', fontWeight: 700 }}>{o.orderNumber}</td>
                        <td style={{ padding: '10px 8px' }}>{o.customerName}</td>
                        <td style={{ padding: '10px 8px' }}><span className="badge badge-sage">{formatLabel(o.status)}</span></td>
                        <td style={{ padding: '10px 8px', fontWeight: 700 }}>{formatINR(o.totalAmount)}</td>
                        <td style={{ padding: '10px 8px', color: 'var(--ink-muted)' }}>{formatDate(o.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Products Manager */}
      {tab === 'products' && (
        <div className="card" style={{ padding: 22, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: 10 }}>Specimen</th>
                <th style={{ padding: 10 }}>Category</th>
                <th style={{ padding: 10 }}>Price</th>
                <th style={{ padding: 10 }}>Stock</th>
                <th style={{ padding: 10 }}>Status</th>
                <th style={{ padding: 10 }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>{p.name}</td>
                  <td style={{ padding: 10 }}>{p.categoryName}</td>
                  <td style={{ padding: 10 }}>{formatINR(p.basePrice)}</td>
                  <td style={{ padding: 10 }}>
                    <span className={p.stockQuantity < 15 ? 'badge badge-terracotta' : 'badge badge-sage'}>{p.stockQuantity}</span>
                  </td>
                  <td style={{ padding: 10 }}>{p.active ? 'Active' : 'Archived'}</td>
                  <td style={{ padding: 10, display: 'flex', gap: 8 }}>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleRestock(p.id)} title="Add +25 Stock">+25</button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditProduct(p)}><Edit3 size={14} /></button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleArchiveProduct(p.id)}><Trash2 size={14} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Orders Manager */}
      {tab === 'orders' && (
        <div className="card" style={{ padding: 22, overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.9rem' }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border)' }}>
                <th style={{ padding: 10 }}>Order #</th>
                <th style={{ padding: 10 }}>Customer</th>
                <th style={{ padding: 10 }}>Payment</th>
                <th style={{ padding: 10 }}>Total</th>
                <th style={{ padding: 10 }}>Update Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: 10, fontWeight: 700 }}>{o.orderNumber}</td>
                  <td style={{ padding: 10 }}>{o.customerName}<div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{o.customerEmail}</div></td>
                  <td style={{ padding: 10 }}>{o.paymentMethod} · {o.paymentStatus}</td>
                  <td style={{ padding: 10, fontWeight: 700 }}>{formatINR(o.totalAmount)}</td>
                  <td style={{ padding: 10 }}>
                    <select className="select" value={o.status} onChange={(e) => handleUpdateOrderStatus(o.orderNumber, e.target.value)}>
                      {['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'].map((s) => (
                        <option key={s} value={s}>{formatLabel(s)}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Coupons Manager */}
      {tab === 'coupons' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 24 }}>
          <form onSubmit={handleCreateCoupon} className="card" style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <h3 style={{ fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}><Tag size={17} /> Create Promo Code</h3>
            <input className="input" required placeholder="Code (e.g. MONSOON15)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} />
            <input className="input" required placeholder="Description" value={couponForm.description} onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })} />
            <select className="select" value={couponForm.discountType} onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}>
              <option value="PERCENTAGE">Percentage</option>
              <option value="FIXED">Fixed Amount (₹)</option>
              <option value="FREE_SHIPPING">Free Shipping</option>
            </select>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <input type="number" className="input" required placeholder="Value" value={couponForm.discountValue} onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })} />
              <input type="number" className="input" required placeholder="Min Order ₹" value={couponForm.minOrderAmount} onChange={(e) => setCouponForm({ ...couponForm, minOrderAmount: e.target.value })} />
            </div>
            <button type="submit" className="btn btn-primary">Create Coupon</button>
          </form>

          <div className="card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: 14 }}>Active Coupons ({coupons.length})</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {coupons.map((c) => (
                <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{c.code} <span className="badge badge-sage">{c.discountType}</span></div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>{c.description} · Used {c.usedCount}x</div>
                  </div>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteCoupon(c.id)}>
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Subscriptions & Loyalty Overview */}
      {tab === 'subscriptions' && subsLoyalty && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>Active Subscriptions</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--forest)', marginTop: 6 }}>{subsLoyalty.activeSubscriptions}</div>
            </div>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>Paused Subscriptions</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--warning)', marginTop: 6 }}>{subsLoyalty.pausedSubscriptions}</div>
            </div>
            <div className="card" style={{ padding: 20 }}>
              <div style={{ color: 'var(--ink-muted)', fontSize: '0.84rem' }}>Total LeafPoints Issued</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--terracotta)', marginTop: 6 }}>{subsLoyalty.totalPointsIssued}</div>
            </div>
          </div>

          <div className="card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: '1.25rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
              <RefreshCw size={17} /> Customer Auto-Replenish Plans ({subsLoyalty.subscriptions?.length || 0})
            </h3>
            {subsLoyalty.subscriptions?.length === 0 ? (
              <p style={{ color: 'var(--ink-muted)' }}>No subscriptions yet.</p>
            ) : (
              subsLoyalty.subscriptions.map((s) => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: '0.9rem' }}>
                  <span><strong>{s.productName}</strong> — {s.customerName} (Every {s.intervalDays}d)</span>
                  <span className="badge badge-sage">{s.status}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Q&A Moderation */}
      {tab === 'questions' && (
        <div className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 style={{ fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageCircleQuestion size={18} /> Customer Q&A Moderation
          </h3>
          {questions.map((q) => (
            <div key={q.id} style={{ paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <span className="badge badge-cream">{q.productName}</span>{' '}
                  <strong style={{ marginLeft: 6 }}>{q.question}</strong>
                </div>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => handleDeleteQuestion(q.id)}><Trash2 size={14} /></button>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>Asked by {q.authorName} · {formatDate(q.createdAt)}</div>
              {q.answer && (
                <div style={{ marginTop: 8, background: 'var(--sage-soft)', padding: '8px 12px', borderRadius: 8, fontSize: '0.88rem' }}>
                  <strong>Answer:</strong> {q.answer}
                </div>
              )}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                <input
                  className="input"
                  placeholder="Write or update botanist answer..."
                  value={answerDrafts[q.id] ?? q.answer ?? ''}
                  onChange={(e) => setAnswerDrafts({ ...answerDrafts, [q.id]: e.target.value })}
                />
                <button type="button" className="btn btn-primary btn-sm" onClick={() => handleAnswerQuestion(q.id)}>Publish</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Product Modal with Keyless AI Copy Generator */}
      {productModalOpen && (
        <div className="backdrop backdrop-center" onClick={() => setProductModalOpen(false)}>
          <form className="modal-panel" onClick={(e) => e.stopPropagation()} onSubmit={handleSaveProduct} style={{ padding: 28, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ fontSize: '1.6rem' }}>{editingId ? 'Edit Botanical Product' : 'New Botanical Product'}</h2>
              <button type="button" className="btn btn-terracotta btn-sm" disabled={generatingCopy} onClick={handleGenerateAiCopy}>
                <Sparkles size={14} /> {generatingCopy ? 'Writing Copy...' : 'AI Copy Generator'}
              </button>
            </div>
            <input className="input" required placeholder="Product Name" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value, slug: editingId ? productForm.slug : e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })} />
            <input className="input" required placeholder="URL Slug" value={productForm.slug} onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })} />
            <select className="select" value={productForm.categoryId} onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="input" placeholder="Botanical Name" value={productForm.botanicalName} onChange={(e) => setProductForm({ ...productForm, botanicalName: e.target.value })} />
            <input type="number" className="input" required placeholder="Base Price ₹" value={productForm.basePrice} onChange={(e) => setProductForm({ ...productForm, basePrice: e.target.value })} />
            <input type="number" className="input" required placeholder="Stock Quantity" value={productForm.stockQuantity} onChange={(e) => setProductForm({ ...productForm, stockQuantity: e.target.value })} />
            <input className="input" style={{ gridColumn: '1 / -1' }} required placeholder="Image URL" value={productForm.primaryImageUrl} onChange={(e) => setProductForm({ ...productForm, primaryImageUrl: e.target.value })} />
            <input className="input" style={{ gridColumn: '1 / -1' }} required placeholder="Short Description" value={productForm.shortDescription} onChange={(e) => setProductForm({ ...productForm, shortDescription: e.target.value })} />
            <textarea className="textarea" style={{ gridColumn: '1 / -1' }} rows={3} required placeholder="Full Description" value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
            <div style={{ gridColumn: '1 / -1', display: 'flex', gap: 16 }}>
              <label><input type="checkbox" checked={productForm.petFriendly} onChange={(e) => setProductForm({ ...productForm, petFriendly: e.target.checked })} /> Pet Friendly</label>
              <label><input type="checkbox" checked={productForm.bestseller} onChange={(e) => setProductForm({ ...productForm, bestseller: e.target.checked })} /> Best Seller</label>
              <label><input type="checkbox" checked={productForm.active} onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })} /> Active</label>
            </div>
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setProductModalOpen(false)}>Cancel</button>
              <button type="submit" className="btn btn-primary">Save Product</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
