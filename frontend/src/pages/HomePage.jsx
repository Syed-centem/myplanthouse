import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  PawPrint,
  Sparkles,
  Sun,
  Moon,
  Wind,
  Sprout,
  Star,
  Mail,
  BookOpen,
  X,
  Compass,
  PackagePlus,
  Clock
} from 'lucide-react';
import api from '../api/client';
import BotanicalImage from '../components/common/BotanicalImage';
import ProductCard from '../components/common/ProductCard';
import QuickViewModal from '../components/common/QuickViewModal';
import SkeletonCard from '../components/common/SkeletonCard';
import { useCompare } from '../context/CompareContext';
import { useToast } from '../context/ToastContext';
import { formatINR } from '../utils/format';

const CARE_TABS = [
  { key: 'BEGINNER', label: 'Beginner Friendly', icon: Sprout, params: { careLevel: 'BEGINNER', size: 4 } },
  { key: 'LOW_LIGHT', label: 'Low Light Heroes', icon: Moon, params: { sunlight: 'LOW_LIGHT', size: 4 } },
  { key: 'PET_SAFE', label: 'Pet Safe', icon: PawPrint, params: { petFriendly: true, size: 4 } },
  { key: 'AIR_PURIFYING', label: 'Air Purifying', icon: Wind, params: { airPurifying: true, size: 4 } }
];

const ROOM_COLLECTIONS = [
  {
    title: 'Living Room Statement',
    subtitle: 'Architectural Monsteras, Fiddle Figs & Palms',
    to: '/shop?plantSize=LARGE',
    img: 'https://images.unsplash.com/photo-1614594975525-e45190c55d0b?auto=format&fit=crop&w=900&q=80'
  },
  {
    title: 'Shaded Bedroom Sanctuary',
    subtitle: 'Air-purifying Snake Plants & ZZ Gems',
    to: '/shop?sunlight=LOW_LIGHT',
    img: 'https://images.unsplash.com/photo-1593482892290-f54927ae1bb6?auto=format&fit=crop&w=900&q=80'
  },
  {
    title: 'Sunny Kitchen Herb Bar',
    subtitle: 'Tulsi, Rosemary, Basil & Curry Leaf',
    to: '/shop?category=outdoor-plants',
    img: 'https://images.unsplash.com/photo-1515586000433-45406d8e6662?auto=format&fit=crop&w=900&q=80'
  },
  {
    title: 'Pet-Friendly Nursery',
    subtitle: '100% Non-Toxic Foliage for Cats & Dogs',
    to: '/shop?petFriendly=true',
    img: 'https://images.unsplash.com/photo-1600411833196-7c1f6b1a8b90?auto=format&fit=crop&w=900&q=80'
  }
];

const FIELD_NOTES = [
  {
    id: 'soil',
    tag: 'Substrate Science',
    title: 'Why Chunky Aroid Mix Stops Root Rot Forever',
    readTime: '3 min read',
    summary: 'Heavy garden mud suffocates indoor roots. Combining washed coco chips, pine bark, and perlite mimics rainforest canopy airflow.',
    body: 'Most indoor tropicals like Monstera, Philodendron, and Anthurium are epiphytes or hemiepiphytes in nature—their roots cling to mossy bark rather than dense clay. Blending 40% coconut husk chips, 30% aged pine bark, 20% volcanic perlite, and 10% vermicompost creates micro-pockets of oxygen so excess water drains cleanly within seconds while holding gentle humidity.',
    ctaLabel: 'Shop Potting Substrates',
    ctaTo: '/shop?category=potting-soil'
  },
  {
    id: 'planters',
    tag: 'Vessel Craft',
    title: 'Terracotta vs. Glazed Stoneware: Choosing the Right Pot',
    readTime: '2 min read',
    summary: 'Match porous unglazed clay to arid succulents and glazed ceramic vessels to moisture-loving ferns and calatheas.',
    body: 'Kiln-fired unglazed terracotta breathes through microscopic clay pores, pulling extra moisture out of the root ball—making it ideal for Snake Plants, ZZ Plants, Jade, and Desert Rose Adenium. Satin-glazed stoneware slows evaporation, helping humidity-lovers like Calathea Orbifolia, Peace Lilies, and Ferns stay evenly hydrated between waterings.',
    ctaLabel: 'Browse Ceramic & Clay Pots',
    ctaTo: '/shop?category=ceramic-planters'
  },
  {
    id: 'feeding',
    tag: 'Organic Nutrition',
    title: 'Seasonal Feeding Calendar for Lush Indoor & Terrace Growth',
    readTime: '4 min read',
    summary: 'When to apply cold-pressed seaweed kelp tonic, steamed bone meal, and neem cake pellets without salt buildup.',
    body: 'During active spring and monsoon growth, dilute Seaweed Liquid Kelp Tonic every 14 days to encourage new unfurling leaves. Top-dress fruiting citrus, hibiscus, and roses monthly with Vermicompost and Steamed Bone Meal for resilient flowering. Pause heavy feeding in deep winter when daylight hours shorten.',
    ctaLabel: 'Explore Organic Fertilizers',
    ctaTo: '/shop?category=fertilizers'
  }
];

const TESTIMONIALS = [
  {
    name: 'Meera Kulkarni',
    city: 'Bengaluru',
    quote: 'My Monstera and speckled stoneware pot arrived inside a ventilated crate—zero soil spill and three fresh leaves unfurling.'
  },
  {
    name: 'Rohan Malhotra',
    city: 'Mumbai',
    quote: 'The pet-safe filter saved me hours. Our golden retriever ignores the Parlor Palm and the chunky aroid mix drains cleanly.'
  },
  {
    name: 'Kavya Nair',
    city: 'Kochi',
    quote: 'The brass mister and seaweed kelp tonic turned my shaded study into a thriving conservatory.'
  }
];

export default function HomePage() {
  const { showToast } = useToast();
  const { recentlyViewed } = useCompare();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [bestsellers, setBestsellers] = useState([]);
  const [tabProducts, setTabProducts] = useState([]);
  const [activeTab, setActiveTab] = useState('BEGINNER');
  const [loadingBest, setLoadingBest] = useState(true);
  const [loadingTabs, setLoadingTabs] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [newsletterEmail, setNewsletterEmail] = useState('');

  // Interactive Plant Matcher state
  const [matcher, setMatcher] = useState({
    sunlight: 'BRIGHT_INDIRECT',
    petFriendly: false,
    careLevel: 'BEGINNER'
  });
  const [matchedPlants, setMatchedPlants] = useState([]);
  const [matching, setMatching] = useState(false);

  // Editorial Field Note Modal
  const [activeArticle, setActiveArticle] = useState(null);

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [catRes, bestRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products', { params: { bestseller: true, size: 8 } })
        ]);
        setCategories(catRes.data);
        setBestsellers(bestRes.data.content || []);
      } catch {
        // Handled silently
      } finally {
        setLoadingBest(false);
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    const loadTab = async () => {
      setLoadingTabs(true);
      const tab = CARE_TABS.find((t) => t.key === activeTab) || CARE_TABS[0];
      try {
        const { data } = await api.get('/products', { params: tab.params });
        setTabProducts(data.content || []);
      } catch {
        setTabProducts([]);
      } finally {
        setLoadingTabs(false);
      }
    };
    loadTab();
  }, [activeTab]);

  useEffect(() => {
    const runMatcher = async () => {
      setMatching(true);
      try {
        const params = { sunlight: matcher.sunlight, careLevel: matcher.careLevel, size: 3 };
        if (matcher.petFriendly) params.petFriendly = true;
        const { data } = await api.get('/products', { params });
        setMatchedPlants(data.content || []);
      } catch {
        setMatchedPlants([]);
      } finally {
        setMatching(false);
      }
    };
    runMatcher();
  }, [matcher]);

  const handleNewsletter = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    showToast('Welcome to the MyPlantHouse Journal! Check code GREEN20 for 20% off.');
    setNewsletterEmail('');
  };

  const spotlight = bestsellers[0];

  return (
    <div>
      {/* Editorial Split Hero Banner */}
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="animate-fade-up">
            <span className="badge badge-terracotta" style={{ fontSize: '0.78rem', padding: '6px 14px' }}>
              MyPlantHouse Conservatory · 77+ Curated Specimens
            </span>
            <h1>
              Living <span className="serif-italic" style={{ color: '#F4B9A6' }}>architecture</span> curated for sunlit sanctuaries.
            </h1>
            <p style={{ fontSize: '1.08rem', maxWidth: 530, color: 'rgba(250,248,245,0.88)', marginBottom: 28 }}>
              Acclimated indoor & balcony plants, wheel-thrown terracotta vessels, and peat-free organic blends packed in climate-safe eco-crates.
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14 }}>
              <Link to="/shop" className="btn btn-terracotta">
                Explore Collection <ArrowRight size={17} />
              </Link>
              <Link to="/bundle-builder" className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.65)', color: '#fff' }}>
                <PackagePlus size={17} /> Build Jungle Box (Save 20%)
              </Link>
              <Link to="/compare" className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.45)', color: 'rgba(255,255,255,0.92)' }}>
                Compare Plants
              </Link>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 28, marginTop: 36, paddingTop: 24, borderTop: '1px solid rgba(255,255,255,0.18)' }}>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 700 }}>77+</div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(250,248,245,0.75)' }}>Unique Specimens & Care Tools</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 700 }}>14-Day</div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(250,248,245,0.75)' }}>Live-Arrival Replacement</div>
              </div>
              <div>
                <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.65rem', fontWeight: 700 }}>4.9 ★</div>
                <div style={{ fontSize: '0.8rem', color: 'rgba(250,248,245,0.75)' }}>Verified Plant Parent Rating</div>
              </div>
            </div>
          </div>

          {spotlight && (
            <Link
              to={`/product/${spotlight.slug}`}
              className="card-glass animate-fade-up"
              style={{ padding: 18, color: 'var(--ink)', display: 'flex', flexDirection: 'column', gap: 12, maxWidth: 360, marginLeft: 'auto' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="badge badge-sage">Specimen Spotlight</span>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--forest)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Star size={12} fill="#C86D51" color="#C86D51" /> {Number(spotlight.ratingAvg).toFixed(1)}
                </span>
              </div>
              <div style={{ borderRadius: 12, overflow: 'hidden', aspectRatio: '4 / 3', background: 'var(--cream-dark)' }}>
                <BotanicalImage src={spotlight.primaryImageUrl} alt={spotlight.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 10 }}>
                <div>
                  <h3 style={{ fontSize: '1.22rem' }}>{spotlight.name}</h3>
                  <div style={{ fontSize: '0.78rem', fontStyle: 'italic', color: 'var(--ink-muted)' }}>{spotlight.botanicalName}</div>
                </div>
                <div style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--forest)' }}>{formatINR(spotlight.basePrice)}</div>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Trust Strip */}
      <section style={{ background: 'var(--white)', borderBottom: '1px solid var(--border)', padding: '22px 0' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ShieldCheck size={24} color="var(--forest)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>14-Day Live Guarantee</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Instant replacement if transit stresses a plant</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Truck size={24} color="var(--forest)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Free Shipping ₹999+</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Ventilated, zero-plastic eco-crates</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <PawPrint size={24} color="var(--forest)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Verified Pet-Safe Tags</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Curated non-toxic foliage for cats & dogs</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <Sparkles size={24} color="var(--forest)" />
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>Greenhouse Acclimated</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>Pest-free & rooted in organic substrates</div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Category Showcase */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Curated Departments</span>
              <h2>Shop by Category</h2>
            </div>
            <Link to="/shop" className="btn btn-outline btn-sm">View All 77 Items</Link>
          </div>

          <div className="bento-categories">
            {categories.map((cat, idx) => {
              const spanClass = idx < 2 ? 'bento-span-6' : 'bento-span-3';
              const colSpan = idx < 2 ? 'span 6' : 'span 3';
              return (
                <Link
                  key={cat.id}
                  to={`/shop?category=${cat.slug}`}
                  className={`bento-card ${spanClass}`}
                  style={{ gridColumn: colSpan, minHeight: idx < 2 ? 290 : 240 }}
                >
                  <BotanicalImage src={cat.imageUrl} alt={cat.name} />
                  <div className="bento-card-scrim">
                    <h3 style={{ color: '#fff', fontSize: idx < 2 ? '1.55rem' : '1.18rem', marginBottom: 4 }}>{cat.name}</h3>
                    <p style={{ fontSize: '0.8rem', color: 'rgba(250,248,245,0.82)', marginBottom: 8 }}>{cat.description}</p>
                    <span style={{ fontSize: '0.8rem', color: '#F4B9A6', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      Browse Collection <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Interactive Botanical Matcher Quiz */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="card" style={{ padding: '34px 32px', background: 'linear-gradient(135deg, #FFFFFF 0%, var(--sage-soft) 100%)', borderColor: '#C4D7CB' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 20, marginBottom: 24, alignItems: 'flex-end' }}>
              <div>
                <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Compass size={14} /> Interactive Plant Finder
                </span>
                <h2 style={{ fontSize: 'clamp(1.7rem, 2.8vw, 2.25rem)', marginTop: 6 }}>Match a Plant to Your Space</h2>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 165 }}
                  value={matcher.sunlight}
                  onChange={(e) => setMatcher({ ...matcher, sunlight: e.target.value })}
                  aria-label="Room sunlight"
                >
                  <option value="BRIGHT_INDIRECT">Bright Indirect Light</option>
                  <option value="LOW_LIGHT">Shaded / Low Light</option>
                  <option value="FULL_SUN">Sunny Balcony / Full Sun</option>
                </select>

                <select
                  className="select"
                  style={{ width: 'auto', minWidth: 155 }}
                  value={matcher.careLevel}
                  onChange={(e) => setMatcher({ ...matcher, careLevel: e.target.value })}
                  aria-label="Care level"
                >
                  <option value="BEGINNER">Beginner Easy</option>
                  <option value="MODERATE">Moderate Care</option>
                </select>

                <button
                  type="button"
                  className={matcher.petFriendly ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                  onClick={() => setMatcher({ ...matcher, petFriendly: !matcher.petFriendly })}
                >
                  <PawPrint size={15} /> {matcher.petFriendly ? 'Pet Safe Only ✓' : 'Pet Safe Filter'}
                </button>
              </div>
            </div>

            <div className="product-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              {matching
                ? Array.from({ length: 3 }).map((_, i) => <SkeletonCard key={i} />)
                : matchedPlants.length > 0
                ? matchedPlants.map((p) => <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />)
                : (
                  <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: 24, color: 'var(--ink-muted)' }}>
                    No exact 3-way match—try toggling Pet Safe or switching light level.
                  </div>
                )}
            </div>
          </div>
        </div>
      </section>

      {/* Best Sellers */}
      <section className="section" style={{ paddingTop: 18 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Most Loved Specimens</span>
              <h2>Conservatory Best Sellers</h2>
            </div>
            <Link to="/shop?bestseller=true" className="btn btn-outline btn-sm">Shop Best Sellers</Link>
          </div>

          <div className="product-grid">
            {loadingBest
              ? Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
              : bestsellers.slice(0, 8).map((p) => (
                  <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
                ))}
          </div>
        </div>
      </section>

      {/* Curated Room Collections */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Styled by Space</span>
              <h2>Shop by Room & Atmosphere</h2>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 18 }}>
            {ROOM_COLLECTIONS.map((room) => (
              <Link key={room.title} to={room.to} className="bento-card" style={{ minHeight: 280 }}>
                <BotanicalImage src={room.img} alt={room.title} />
                <div className="bento-card-scrim">
                  <h3 style={{ color: '#fff', fontSize: '1.25rem', marginBottom: 4 }}>{room.title}</h3>
                  <p style={{ fontSize: '0.82rem', color: 'rgba(250,248,245,0.82)' }}>{room.subtitle}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Care-Level Tabs */}
      <section className="section" style={{ background: 'var(--white)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div className="container">
          <div className="section-header" style={{ flexWrap: 'wrap' }}>
            <div>
              <span className="eyebrow">Matched to Your Home</span>
              <h2>Find Plants by Lifestyle & Light</h2>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {CARE_TABS.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={active ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                  >
                    <Icon size={15} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="product-grid">
            {loadingTabs
              ? Array.from({ length: 4 }).map((_, idx) => <SkeletonCard key={idx} />)
              : tabProducts.map((p) => (
                  <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
                ))}
          </div>
        </div>
      </section>

      {/* Botanical Field Notes (Editorial Care Journal) */}
      <section className="section">
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Botanical Field Notes</span>
              <h2>Care Guides from Our Horticulturists</h2>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 22 }}>
            {FIELD_NOTES.map((note) => (
              <article key={note.id} className="card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="badge badge-sage">{note.tag}</span>
                  <span style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{note.readTime}</span>
                </div>
                <h3 style={{ fontSize: '1.28rem' }}>{note.title}</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-muted)', flex: 1 }}>{note.summary}</p>
                <button
                  type="button"
                  onClick={() => setActiveArticle(note)}
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    color: 'var(--forest)',
                    fontWeight: 700,
                    fontSize: '0.88rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    marginTop: 6
                  }}
                >
                  <BookOpen size={15} /> Read Care Note <ArrowRight size={14} />
                </button>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Editorial Feature Banner */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div
            className="card split-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: '1.1fr 1fr',
              overflow: 'hidden',
              background: 'linear-gradient(135deg, var(--forest-deep) 0%, var(--forest) 100%)',
              color: 'var(--white)',
              border: 'none'
            }}
          >
            <div style={{ padding: '48px 42px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 16 }}>
              <span className="eyebrow" style={{ color: '#F4B9A6' }}>The Living Ritual</span>
              <h2 style={{ color: 'var(--white)', fontSize: 'clamp(1.8rem, 3vw, 2.5rem)' }}>
                Pair every plant with breathable soil & heirloom brass tools.
              </h2>
              <p style={{ color: 'rgba(250,248,245,0.84)', maxWidth: 460 }}>
                Healthy roots begin below the rim. Explore our chunky coco-perlite aroid mix, cold-pressed seaweed kelp tonic, and wheel-thrown terracotta planters.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 8 }}>
                <button type="button" className="btn btn-terracotta" onClick={() => navigate('/product/complete-indoor-jungle-care-kit')}>
                  Shop Care Kit
                </button>
                <Link to="/shop?category=potting-soil" className="btn btn-outline" style={{ borderColor: 'rgba(255,255,255,0.5)', color: '#fff' }}>
                  Explore Potting Mixes
                </Link>
              </div>
            </div>
            <div style={{ minHeight: 340 }}>
              <BotanicalImage
                src="https://images.unsplash.com/photo-1466781783364-36c955e42a7f?auto=format&fit=crop&w=1000&q=80"
                alt="MyPlantHouse botanical care kit"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="section-header">
            <div>
              <span className="eyebrow">Verified Plant Parents</span>
              <h2>Growing Across 40+ Indian Cities</h2>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 22 }}>
            {TESTIMONIALS.map((t) => (
              <div key={t.name} className="card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={15} fill="#C86D51" color="#C86D51" />
                  ))}
                </div>
                <p style={{ color: 'var(--ink)', fontSize: '0.96rem' }}>"{t.quote}"</p>
                <div style={{ marginTop: 'auto', fontSize: '0.84rem', fontWeight: 700, color: 'var(--forest)' }}>
                  {t.name} · <span style={{ fontWeight: 500, color: 'var(--ink-muted)' }}>{t.city}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Viewed */}
      {recentlyViewed && recentlyViewed.length > 0 && (
        <section className="section" style={{ paddingTop: 12 }}>
          <div className="container">
            <div className="section-header">
              <div>
                <span className="eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} /> Continue Exploring
                </span>
                <h2>Recently Viewed Specimens</h2>
              </div>
              <Link to="/compare" className="btn btn-outline btn-sm">
                Open Comparator
              </Link>
            </div>
            <div className="product-grid">
              {recentlyViewed.slice(0, 4).map((p) => (
                <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Newsletter */}
      <section className="section" style={{ paddingTop: 12 }}>
        <div className="container">
          <div className="card" style={{ padding: '44px 32px', background: 'var(--sage)', borderColor: '#C4D7CB', textAlign: 'center' }}>
            <span className="eyebrow">Seasonal Care Dispatch</span>
            <h2 style={{ marginTop: 8, marginBottom: 10 }}>Join the MyPlantHouse Journal</h2>
            <p style={{ color: 'var(--ink-muted)', maxWidth: 520, margin: '0 auto 24px' }}>
              Receive seasonal repotting calendars, rare restock alerts, and subscriber-only botanical offers.
            </p>
            <form onSubmit={handleNewsletter} style={{ display: 'flex', flexWrap: 'wrap', gap: 10, maxWidth: 460, margin: '0 auto' }}>
              <div style={{ position: 'relative', flex: '1 1 240px' }}>
                <Mail size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
                <input
                  type="email"
                  required
                  className="input"
                  style={{ paddingLeft: 40, borderRadius: 999 }}
                  placeholder="you@example.com"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary">Subscribe</button>
            </form>
          </div>
        </div>
      </section>

      {/* Field Note Reading Modal */}
      {activeArticle && (
        <div className="backdrop backdrop-center" onClick={() => setActiveArticle(null)} role="dialog" aria-modal="true">
          <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620, padding: 32, position: 'relative' }}>
            <button type="button" className="icon-btn" onClick={() => setActiveArticle(null)} style={{ position: 'absolute', top: 18, right: 18 }} aria-label="Close">
              <X size={18} />
            </button>
            <span className="badge badge-sage">{activeArticle.tag} · {activeArticle.readTime}</span>
            <h2 style={{ fontSize: '1.85rem', marginTop: 12, marginBottom: 14 }}>{activeArticle.title}</h2>
            <p style={{ color: 'var(--ink)', lineHeight: 1.75, marginBottom: 24 }}>{activeArticle.body}</p>
            <Link to={activeArticle.ctaTo} onClick={() => setActiveArticle(null)} className="btn btn-primary">
              {activeArticle.ctaLabel} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      )}

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
