import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Sun,
  Droplets,
  Thermometer,
  Wind,
  PawPrint,
  Sprout,
  ShoppingBag,
  Heart,
  MapPin,
  CheckCircle2,
  Star,
  Plus,
  Scale,
  RefreshCw,
  Bell,
  MessageCircleQuestion
} from 'lucide-react';
import api, { extractErrorMessage } from '../api/client';
import BotanicalImage from '../components/common/BotanicalImage';
import ProductCard from '../components/common/ProductCard';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatINR, formatLabel } from '../utils/format';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { user, isAuthenticated } = useAuth();
  const { toggleCompare, isCompared, trackRecentlyViewed, recentlyViewed } = useCompare();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState('');
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [qty, setQty] = useState(1);

  const [purchaseMode, setPurchaseMode] = useState('ONETIME'); // ONETIME | SUBSCRIBE
  const [intervalDays, setIntervalDays] = useState(30);
  const [subscribing, setSubscribing] = useState(false);

  const [notifyEmail, setNotifyEmail] = useState('');
  const [notifying, setNotifying] = useState(false);

  const [pincode, setPincode] = useState('');
  const [pincodeResult, setPincodeResult] = useState(null);
  const [checkingPin, setCheckingPin] = useState(false);

  const [socialTab, setSocialTab] = useState('reviews'); // reviews | qna
  const [reviews, setReviews] = useState([]);
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '', photoUrl: '' });
  const [submittingReview, setSubmittingReview] = useState(false);

  const [questions, setQuestions] = useState([]);
  const [questionText, setQuestionText] = useState('');
  const [askingQ, setAskingQ] = useState(false);

  useEffect(() => {
    if (user?.email) setNotifyEmail(user.email);
  }, [user]);

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      try {
        const { data } = await api.get(`/products/${slug}`);
        setProduct(data);
        setActiveImage(data.galleryUrls?.[0] || data.primaryImageUrl);
        setSelectedVariant(data.variants?.[0] || null);
        setReviews(data.reviews || []);
        trackRecentlyViewed(data);
        api.get(`/products/${data.id}/questions`).then((qRes) => setQuestions(qRes.data || [])).catch(() => {});
      } catch {
        setProduct(null);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
  }, [slug, trackRecentlyViewed]);

  if (loading) {
    return (
      <div className="container" style={{ padding: '48px 24px' }}>
        <div className="skeleton" style={{ height: 420, borderRadius: 18 }} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container" style={{ padding: '72px 24px', textAlign: 'center' }}>
        <h2>Botanical specimen not found</h2>
        <Link to="/shop" className="btn btn-primary" style={{ marginTop: 18 }}>Back to Shop</Link>
      </div>
    );
  }

  const activePrice = Number(selectedVariant ? selectedVariant.finalPrice : product.basePrice);
  const subscribePrice = Math.round(activePrice * 0.85);
  const activeStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;
  const isWishlisted = wishlistIds.has(product.id);
  const compared = isCompared(product.id);

  const handlePincodeCheck = async (e) => {
    e.preventDefault();
    setCheckingPin(true);
    try {
      const { data } = await api.get('/products/pincode-check', { params: { pincode } });
      setPincodeResult(data);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setCheckingPin(false);
    }
  };

  const handleAddBundle = async () => {
    await addToCart(product, selectedVariant, 1, false);
    for (const item of product.frequentlyBoughtTogether || []) {
      await addToCart(item, item.variants?.[0] || null, 1, false);
    }
    showToast('Complete botanical bundle added to your bag!');
  };

  const handleStartSubscription = async () => {
    if (!isAuthenticated) {
      showToast('Please sign in to activate Subscribe & Save.', 'info');
      navigate('/auth', { state: { from: `/product/${slug}` } });
      return;
    }
    setSubscribing(true);
    try {
      await api.post('/subscriptions', {
        productId: product.id,
        variantId: selectedVariant?.id || null,
        quantity: qty,
        intervalDays
      });
      showToast(`Auto-Replenish started! ${product.name} will deliver every ${intervalDays} days at 15% off.`);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubscribing(false);
    }
  };

  const handleStockNotify = async (e) => {
    e.preventDefault();
    setNotifying(true);
    try {
      const { data } = await api.post(`/products/${product.id}/notify`, { email: notifyEmail });
      showToast(data.message);
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setNotifying(false);
    }
  };

  const handleReviewPhotoUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setReviewForm((prev) => ({ ...prev, photoUrl: String(reader.result || '') }));
    reader.readAsDataURL(file);
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      const { data } = await api.post(`/products/${product.id}/reviews`, reviewForm);
      setReviews((prev) => [data, ...prev]);
      setReviewForm({ rating: 5, title: '', comment: '', photoUrl: '' });
      showToast('Review published! LeafPoints credited to your wallet.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleAskQuestion = async (e) => {
    e.preventDefault();
    setAskingQ(true);
    try {
      const { data } = await api.post(`/products/${product.id}/questions`, { question: questionText });
      setQuestions((prev) => [data, ...prev]);
      setQuestionText('');
      showToast('Question posted! Our botanist team will reply shortly.');
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    } finally {
      setAskingQ(false);
    }
  };

  const otherRecentlyViewed = recentlyViewed.filter((r) => r.id !== product.id).slice(0, 4);

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 64 }}>
      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginBottom: 22 }}>
        <Link to="/">Home</Link> / <Link to={`/shop?category=${product.categorySlug}`}>{product.categoryName}</Link> /{' '}
        <span style={{ color: 'var(--forest)', fontWeight: 600 }}>{product.name}</span>
      </div>

      {/* Top PDP Split */}
      <div className="pdp-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.05fr', gap: 42, alignItems: 'start' }}>
        {/* Gallery */}
        <div>
          <div style={{ borderRadius: 20, overflow: 'hidden', aspectRatio: '4 / 5', background: 'var(--cream-dark)', border: '1px solid var(--border)' }}>
            <BotanicalImage src={activeImage} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>
          {product.galleryUrls?.length > 1 && (
            <div style={{ display: 'flex', gap: 12, marginTop: 12 }}>
              {product.galleryUrls.map((url) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImage(url)}
                  style={{
                    width: 78,
                    height: 92,
                    padding: 0,
                    borderRadius: 10,
                    overflow: 'hidden',
                    border: activeImage === url ? '2px solid var(--forest)' : '1px solid var(--border)'
                  }}
                >
                  <BotanicalImage src={url} alt={product.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <span className="eyebrow">{product.categoryName}</span>
            <h1 style={{ fontSize: 'clamp(2rem, 3.5vw, 2.7rem)', marginTop: 6 }}>{product.name}</h1>
            {product.botanicalName && (
              <p style={{ fontStyle: 'italic', color: 'var(--ink-muted)', marginTop: 4 }}>{product.botanicalName}</p>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--forest)' }}>
              {formatINR(purchaseMode === 'SUBSCRIBE' ? subscribePrice : activePrice)}
            </span>
            {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.basePrice) && (
              <span className="price-compare" style={{ fontSize: '1.05rem' }}>{formatINR(product.compareAtPrice)}</span>
            )}
            <span className="badge badge-sage">
              <Star size={12} fill="#C86D51" color="#C86D51" />
              {Number(product.ratingAvg).toFixed(1)} ({reviews.length || product.reviewCount} reviews)
            </span>
            <span className={activeStock > 0 ? 'badge badge-cream' : 'badge badge-danger'}>
              {activeStock > 0 ? `${activeStock} ready to ship` : 'Out of stock'}
            </span>
          </div>

          <p style={{ color: 'var(--ink)', lineHeight: 1.7 }}>{product.description}</p>

          {/* Variant Selector */}
          {product.variants?.length > 0 && (
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: 8 }}>Select Size & Planter Vessel</div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 10 }}>
                {product.variants.map((v) => {
                  const selected = selectedVariant?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariant(v)}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        border: selected ? '2px solid var(--forest)' : '1px solid var(--border)',
                        background: selected ? 'var(--sage)' : 'var(--white)',
                        textAlign: 'left'
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--forest-deep)' }}>{v.sizeLabel}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{v.planterOption}</div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--forest)', marginTop: 4 }}>
                        {formatINR(v.finalPrice)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* One-Time vs Subscribe & Save 15% */}
          <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => setPurchaseMode('ONETIME')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: purchaseMode === 'ONETIME' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: purchaseMode === 'ONETIME' ? 'var(--sage-soft)' : '#fff',
                  textAlign: 'left'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>One-Time Purchase</div>
                <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{formatINR(activePrice)}</div>
              </button>
              <button
                type="button"
                onClick={() => setPurchaseMode('SUBSCRIBE')}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: purchaseMode === 'SUBSCRIBE' ? '2px solid var(--forest)' : '1px solid var(--border)',
                  background: purchaseMode === 'SUBSCRIBE' ? 'var(--sage-soft)' : '#fff',
                  textAlign: 'left'
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '0.86rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <RefreshCw size={13} color="var(--terracotta)" /> Subscribe & Save 15%
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--success)', fontWeight: 700 }}>{formatINR(subscribePrice)} / delivery</div>
              </button>
            </div>
            {purchaseMode === 'SUBSCRIBE' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>Deliver every:</span>
                <select className="select" style={{ width: 'auto' }} value={intervalDays} onChange={(e) => setIntervalDays(Number(e.target.value))}>
                  <option value={30}>30 Days</option>
                  <option value={60}>60 Days</option>
                  <option value={90}>90 Days</option>
                </select>
              </div>
            )}
          </div>

          {/* Add to Cart Row */}
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', border: '1px solid var(--border)', borderRadius: 999, background: 'var(--white)' }}>
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} style={{ border: 'none', background: 'none', padding: '12px 16px', fontWeight: 700 }}>-</button>
              <span style={{ minWidth: 28, textAlign: 'center', fontWeight: 700 }}>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(activeStock || 10, q + 1))} style={{ border: 'none', background: 'none', padding: '12px 16px', fontWeight: 700 }}>+</button>
            </div>

            {purchaseMode === 'SUBSCRIBE' ? (
              <button
                type="button"
                className="btn btn-terracotta"
                style={{ flex: 1, minWidth: 200 }}
                disabled={subscribing}
                onClick={handleStartSubscription}
              >
                <RefreshCw size={16} />
                {subscribing ? 'Activating...' : `Start Auto-Replenish (${formatINR(subscribePrice)})`}
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                style={{ flex: 1, minWidth: 200 }}
                disabled={activeStock <= 0}
                onClick={() => addToCart(product, selectedVariant, qty, true)}
              >
                <ShoppingBag size={17} />
                {activeStock <= 0 ? 'Currently Sold Out' : 'Add to Botanical Bag'}
              </button>
            )}

            <button
              type="button"
              className="icon-btn"
              style={{ width: 48, height: 48 }}
              onClick={() => toggleWishlist(product.id)}
              aria-label="Wishlist"
            >
              <Heart size={19} fill={isWishlisted ? '#C86D51' : 'none'} color={isWishlisted ? '#C86D51' : 'var(--forest)'} />
            </button>

            <button
              type="button"
              className="icon-btn"
              style={{
                width: 48,
                height: 48,
                background: compared ? 'var(--forest)' : undefined,
                color: compared ? '#fff' : undefined
              }}
              onClick={() => toggleCompare(product)}
              title="Compare side-by-side"
              aria-label="Compare side-by-side"
            >
              <Scale size={18} />
            </button>
          </div>

          {/* Back-in-Stock Notify Me */}
          {activeStock <= 0 && (
            <form onSubmit={handleStockNotify} className="card" style={{ padding: 16, background: 'var(--terracotta-soft)', borderColor: '#EBC2B4' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.88rem', marginBottom: 8 }}>
                <Bell size={16} color="var(--terracotta)" /> Back-in-Stock Restock Alert
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="email"
                  required
                  className="input"
                  placeholder="Enter your email..."
                  value={notifyEmail}
                  onChange={(e) => setNotifyEmail(e.target.value)}
                />
                <button type="submit" className="btn btn-terracotta btn-sm" disabled={notifying}>
                  {notifying ? '...' : 'Notify Me'}
                </button>
              </div>
            </form>
          )}

          {/* 6-Digit Pincode Checker */}
          <div className="card" style={{ padding: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: '0.88rem', marginBottom: 10 }}>
              <MapPin size={16} color="var(--terracotta)" /> Check Eco-Crate Delivery & COD
            </div>
            <form onSubmit={handlePincodeCheck} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input"
                maxLength={6}
                placeholder="Enter 6-digit pincode (e.g. 560001)"
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
              />
              <button type="submit" className="btn btn-outline btn-sm" disabled={checkingPin}>
                {checkingPin ? 'Checking...' : 'Check'}
              </button>
            </form>
            {pincodeResult && (
              <div style={{ marginTop: 10, fontSize: '0.84rem', color: 'var(--forest)', display: 'flex', flexDirection: 'column', gap: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600 }}>
                  <CheckCircle2 size={15} /> {pincodeResult.estimatedDelivery}
                </span>
                <span style={{ color: 'var(--ink-muted)' }}>
                  {pincodeResult.codAvailable ? 'Cash on Delivery & Online Checkout available' : 'Prepaid Online Checkout available'}
                </span>
              </div>
            )}
          </div>

          {/* Care Icon Card */}
          <div className="card" style={{ padding: 18, background: 'var(--white)' }}>
            <h3 style={{ fontSize: '1.1rem', marginBottom: 12 }}>Botanical Care Profile</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 14 }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Sun size={18} color="var(--terracotta)" />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Sunlight</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{formatLabel(product.sunlight)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Droplets size={18} color="var(--accent)" />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Watering</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{formatLabel(product.watering)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Thermometer size={18} color="var(--forest)" />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Climate</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{product.temperatureRange || '18°C - 30°C'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Wind size={18} color="var(--forest)" />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Humidity</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{product.humidity || '45% - 65%'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <Sprout size={18} color="var(--accent)" />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Soil Blend</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{product.soilType || 'Organic Blend'}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <PawPrint size={18} color={product.petFriendly ? 'var(--success)' : 'var(--ink-muted)'} />
                <div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--ink-muted)' }}>Pet Safety</div>
                  <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{product.petFriendly ? 'Pet Friendly' : 'Keep Out of Reach'}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Frequently Bought Together (Complete Your Setup) */}
      {product.frequentlyBoughtTogether?.length > 0 && (
        <section style={{ marginTop: 56 }}>
          <div className="card" style={{ padding: 26, background: 'var(--white)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
              <div>
                <span className="eyebrow">Botanist Pairing</span>
                <h2 style={{ fontSize: '1.6rem', marginTop: 4 }}>Complete Your Setup</h2>
              </div>
              <button type="button" className="btn btn-terracotta btn-sm" onClick={handleAddBundle}>
                <Plus size={15} /> Add Complete Bundle to Bag
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              {product.frequentlyBoughtTogether.map((item) => (
                <Link key={item.id} to={`/product/${item.slug}`} className="card" style={{ padding: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
                  <div style={{ width: 64, height: 76, borderRadius: 10, overflow: 'hidden', flexShrink: 0 }}>
                    <BotanicalImage src={item.primaryImageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{item.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{item.categoryName}</div>
                    <div style={{ fontWeight: 700, color: 'var(--forest)', marginTop: 4 }}>{formatINR(item.basePrice)}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Reviews & Customer Q&A Tabs */}
      <section style={{ marginTop: 56 }}>
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          <button type="button" className={socialTab === 'reviews' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setSocialTab('reviews')}>
            <Star size={14} /> Verified Reviews ({reviews.length})
          </button>
          <button type="button" className={socialTab === 'qna' ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'} onClick={() => setSocialTab('qna')}>
            <MessageCircleQuestion size={14} /> Customer Q&A ({questions.length})
          </button>
        </div>

        {socialTab === 'reviews' ? (
          <div className="pdp-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: 28, alignItems: 'start' }}>
            <div className="card" style={{ padding: 26 }}>
              <h2 style={{ fontSize: '1.6rem', marginBottom: 18 }}>Customer Reviews ({reviews.length})</h2>
              {reviews.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No reviews yet. Be the first plant parent to share your experience!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {reviews.map((rev) => (
                    <div key={rev.id} style={{ paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong style={{ fontSize: '0.95rem' }}>{rev.authorName}</strong>
                          {rev.verifiedPurchase && <span className="badge badge-sage">Verified Buyer</span>}
                        </div>
                        <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{formatDate(rev.createdAt)}</span>
                      </div>
                      <div style={{ display: 'flex', gap: 3, margin: '6px 0' }}>
                        {Array.from({ length: rev.rating }).map((_, i) => (
                          <Star key={i} size={13} fill="#C86D51" color="#C86D51" />
                        ))}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', marginBottom: 4 }}>{rev.title}</div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>{rev.comment}</p>
                      {rev.photoUrl && (
                        <img src={rev.photoUrl} alt="Customer plant photo" style={{ width: 120, height: 120, objectFit: 'cover', borderRadius: 10, marginTop: 10, border: '1px solid var(--border)' }} />
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 26 }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Share a Photo Review (+50 LeafPoints)</h3>
              {!isAuthenticated ? (
                <div>
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', marginBottom: 16 }}>
                    Sign in to post a review and earn LeafPoints rewards.
                  </p>
                  <Link to="/auth" className="btn btn-outline btn-sm">Sign In to Review</Link>
                </div>
              ) : (
                <form onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <select className="select" value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}>
                    <option value={5}>5 Stars — Thriving & Gorgeous</option>
                    <option value={4}>4 Stars — Very Healthy</option>
                    <option value={3}>3 Stars — Good</option>
                    <option value={2}>2 Stars — Needs Care</option>
                    <option value={1}>1 Star — Issue on Arrival</option>
                  </select>
                  <input className="input" required minLength={3} placeholder="Headline" value={reviewForm.title} onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })} />
                  <textarea className="textarea" rows={3} required minLength={10} placeholder="How did your plant settle in?" value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: 6 }}>Attach Photo (Optional)</label>
                    <input type="file" accept="image/*" onChange={handleReviewPhotoUpload} />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                    {submittingReview ? 'Publishing...' : 'Submit Review'}
                  </button>
                </form>
              )}
            </div>
          </div>
        ) : (
          <div className="pdp-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.9fr', gap: 28, alignItems: 'start' }}>
            <div className="card" style={{ padding: 26 }}>
              <h2 style={{ fontSize: '1.6rem', marginBottom: 18 }}>Botanist Q&A ({questions.length})</h2>
              {questions.length === 0 ? (
                <p style={{ color: 'var(--ink-muted)' }}>No questions asked yet. Ask about light, soil, or repotting!</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  {questions.map((q) => (
                    <div key={q.id} style={{ paddingBottom: 14, borderBottom: '1px solid var(--border)' }}>
                      <div style={{ fontWeight: 700, color: 'var(--forest-deep)' }}>Q: {q.question}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: 2 }}>Asked by {q.authorName} · {formatDate(q.createdAt)}</div>
                      {q.answer ? (
                        <div style={{ marginTop: 8, background: 'var(--sage-soft)', padding: '10px 14px', borderRadius: 10, fontSize: '0.9rem' }}>
                          <strong>{q.answeredBy || 'MyPlantHouse Botanist'}:</strong> {q.answer}
                        </div>
                      ) : (
                        <div style={{ marginTop: 6, fontSize: '0.82rem', color: 'var(--ink-muted)', fontStyle: 'italic' }}>Awaiting botanist reply...</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="card" style={{ padding: 26 }}>
              <h3 style={{ fontSize: '1.25rem', marginBottom: 8 }}>Ask Our Horticulturists</h3>
              {!isAuthenticated ? (
                <Link to="/auth" className="btn btn-outline btn-sm">Sign In to Ask</Link>
              ) : (
                <form onSubmit={handleAskQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <textarea className="textarea" rows={4} required minLength={5} placeholder="Ask about watering, pet safety, or pot pairing..." value={questionText} onChange={(e) => setQuestionText(e.target.value)} />
                  <button type="submit" className="btn btn-primary" disabled={askingQ}>
                    {askingQ ? 'Posting...' : 'Ask Question'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Recently Viewed Carousel */}
      {otherRecentlyViewed.length > 0 && (
        <section style={{ marginTop: 56 }}>
          <span className="eyebrow">Your Trail</span>
          <h2 style={{ fontSize: '1.75rem', marginTop: 4, marginBottom: 20 }}>Recently Viewed Specimens</h2>
          <div className="product-grid">
            {otherRecentlyViewed.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
