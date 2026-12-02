import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X, Search, LayoutGrid, Rows3 } from 'lucide-react';
import api from '../api/client';
import ProductCard from '../components/common/ProductCard';
import QuickViewModal from '../components/common/QuickViewModal';
import SkeletonCard from '../components/common/SkeletonCard';
import { formatLabel } from '../utils/format';

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [cols, setCols] = useState(3);

  const filters = {
    q: searchParams.get('q') || '',
    category: searchParams.get('category') || '',
    sunlight: searchParams.get('sunlight') || '',
    watering: searchParams.get('watering') || '',
    plantSize: searchParams.get('plantSize') || '',
    careLevel: searchParams.get('careLevel') || '',
    petFriendly: searchParams.get('petFriendly') || '',
    airPurifying: searchParams.get('airPurifying') || '',
    maxPrice: searchParams.get('maxPrice') || '',
    bestseller: searchParams.get('bestseller') || '',
    sort: searchParams.get('sort') || 'featured',
    page: Number(searchParams.get('page') || 0)
  };

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = { page: filters.page, size: 12, sort: filters.sort };
        if (filters.q) params.q = filters.q;
        if (filters.category) params.category = filters.category;
        if (filters.sunlight) params.sunlight = filters.sunlight;
        if (filters.watering) params.watering = filters.watering;
        if (filters.plantSize) params.plantSize = filters.plantSize;
        if (filters.careLevel) params.careLevel = filters.careLevel;
        if (filters.petFriendly === 'true') params.petFriendly = true;
        if (filters.airPurifying === 'true') params.airPurifying = true;
        if (filters.maxPrice) params.maxPrice = filters.maxPrice;
        if (filters.bestseller === 'true') params.bestseller = true;

        const { data } = await api.get('/products', { params });
        setProducts(data.content || []);
        setTotalPages(Math.max(1, data.totalPages || 1));
        setTotalElements(data.totalElements || 0);
      } catch {
        setProducts([]);
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, [searchParams]);

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearAll = () => setSearchParams({});

  const activeCategoryObj = categories.find((c) => c.slug === filters.category);

  const activeChips = Object.entries(filters)
    .filter(([k, v]) => v && k !== 'sort' && k !== 'page')
    .map(([k, v]) => ({
      key: k,
      label:
        k === 'petFriendly'
          ? 'Pet Safe'
          : k === 'airPurifying'
          ? 'Air Purifying'
          : k === 'bestseller'
          ? 'Best Sellers'
          : k === 'maxPrice'
          ? `Under ₹${v}`
          : `${k === 'q' ? 'Search' : formatLabel(k)}: ${formatLabel(v)}`
    }));

  return (
    <div className="container" style={{ paddingTop: 32, paddingBottom: 56 }}>
      {/* Editorial Collection Header */}
      <div className="card" style={{ padding: '28px 30px', marginBottom: 24, background: 'linear-gradient(125deg, var(--forest-deep) 0%, var(--forest) 68%, #2D6A4F 100%)', color: '#fff', border: 'none' }}>
        <span className="eyebrow" style={{ color: '#F4B9A6' }}>MyPlantHouse Conservatory</span>
        <h1 style={{ color: '#fff', fontSize: 'clamp(1.9rem, 3.8vw, 2.75rem)', marginTop: 6 }}>
          {activeCategoryObj ? activeCategoryObj.name : 'Explore the Botanical Collection'}
        </h1>
        <p style={{ color: 'rgba(250,248,245,0.84)', marginTop: 6, maxWidth: 640 }}>
          {activeCategoryObj
            ? activeCategoryObj.description
            : 'Filter 77+ acclimated indoor plants, sun-loving terrace blooms, ceramic planters, organic fertilizers, and precision tools.'}
        </p>

        {/* Quick Category Pill Strip */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 18 }}>
          <button
            type="button"
            onClick={() => updateFilter('category', '')}
            className="btn btn-sm"
            style={{
              background: !filters.category ? 'var(--terracotta)' : 'rgba(255,255,255,0.14)',
              color: '#fff',
              border: '1px solid rgba(255,255,255,0.22)'
            }}
          >
            All Departments
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className="btn btn-sm"
              style={{
                background: filters.category === cat.slug ? 'var(--terracotta)' : 'rgba(255,255,255,0.14)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.22)'
              }}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      <div className="shop-layout" style={{ display: 'grid', gridTemplateColumns: '275px 1fr', gap: 28, alignItems: 'start' }}>
        {/* Sidebar Filters */}
        <aside className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 18, position: 'sticky', top: 94 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: 'var(--forest)' }}>
              <SlidersHorizontal size={16} /> Refine Specimen
            </div>
            {activeChips.length > 0 && (
              <button type="button" onClick={clearAll} style={{ background: 'none', border: 'none', fontSize: '0.8rem', color: 'var(--terracotta)', fontWeight: 700 }}>
                Reset All
              </button>
            )}
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Search</label>
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-muted)' }} />
              <input
                className="input"
                style={{ paddingLeft: 30, fontSize: '0.88rem' }}
                placeholder="Plant or botanical name..."
                value={filters.q}
                onChange={(e) => updateFilter('q', e.target.value)}
              />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Sunlight</label>
            <select className="select" value={filters.sunlight} onChange={(e) => updateFilter('sunlight', e.target.value)}>
              <option value="">Any Light</option>
              <option value="BRIGHT_INDIRECT">Bright Indirect</option>
              <option value="LOW_LIGHT">Low Light</option>
              <option value="FULL_SUN">Full Sun</option>
              <option value="PARTIAL_SHADE">Partial Shade</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Watering Cadence</label>
            <select className="select" value={filters.watering} onChange={(e) => updateFilter('watering', e.target.value)}>
              <option value="">Any Cadence</option>
              <option value="WEEKLY">Weekly</option>
              <option value="BIWEEKLY">Biweekly</option>
              <option value="DROUGHT_TOLERANT">Drought Tolerant</option>
              <option value="MIST_FREQUENTLY">Mist Frequently</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Specimen Size</label>
            <select className="select" value={filters.plantSize} onChange={(e) => updateFilter('plantSize', e.target.value)}>
              <option value="">All Sizes</option>
              <option value="SMALL">Small</option>
              <option value="MEDIUM">Medium</option>
              <option value="LARGE">Large</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>Care Level</label>
            <select className="select" value={filters.careLevel} onChange={(e) => updateFilter('careLevel', e.target.value)}>
              <option value="">All Levels</option>
              <option value="BEGINNER">Beginner Friendly</option>
              <option value="MODERATE">Moderate</option>
              <option value="EXPERT">Collector</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
              Max Price {filters.maxPrice ? `(₹${filters.maxPrice})` : '(Any)'}
            </label>
            <input
              type="range"
              min="300"
              max="2500"
              step="100"
              value={filters.maxPrice || 2500}
              onChange={(e) => updateFilter('maxPrice', e.target.value === '2500' ? '' : e.target.value)}
              style={{ width: '100%', accentColor: 'var(--forest)' }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={filters.petFriendly === 'true'}
                onChange={(e) => updateFilter('petFriendly', e.target.checked ? 'true' : '')}
              />
              Pet-Safe Foliage
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={filters.airPurifying === 'true'}
                onChange={(e) => updateFilter('airPurifying', e.target.checked ? 'true' : '')}
              />
              Air Purifying
            </label>
          </div>
        </aside>

        {/* Main Grid */}
        <div>
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--ink-muted)' }}>
              Showing <strong>{products.length}</strong> of <strong>{totalElements}</strong> botanical items
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ display: 'flex', gap: 4, border: '1px solid var(--border)', borderRadius: 999, padding: 3, background: 'var(--white)' }}>
                <button
                  type="button"
                  onClick={() => setCols(3)}
                  className="btn btn-sm"
                  style={{ padding: '6px 10px', background: cols === 3 ? 'var(--sage)' : 'transparent', color: 'var(--forest)' }}
                  title="3-column grid"
                >
                  <LayoutGrid size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setCols(2)}
                  className="btn btn-sm"
                  style={{ padding: '6px 10px', background: cols === 2 ? 'var(--sage)' : 'transparent', color: 'var(--forest)' }}
                  title="2-column editorial view"
                >
                  <Rows3 size={15} />
                </button>
              </div>

              <select
                className="select"
                style={{ width: 195 }}
                value={filters.sort}
                onChange={(e) => updateFilter('sort', e.target.value)}
              >
                <option value="featured">Featured & Best Sellers</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
                <option value="newest">Newest Arrivals</option>
              </select>
            </div>
          </div>

          {activeChips.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => updateFilter(chip.key, '')}
                  className="badge badge-sage"
                  style={{ border: 'none', padding: '6px 12px', cursor: 'pointer' }}
                >
                  {chip.label} <X size={13} />
                </button>
              ))}
            </div>
          )}

          {loading ? (
            <div className="product-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {Array.from({ length: 6 }).map((_, idx) => <SkeletonCard key={idx} />)}
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <h3 style={{ marginBottom: 8 }}>No matching botanical items</h3>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 20 }}>Try broadening your light, size, or price filters.</p>
              <button type="button" className="btn btn-primary" onClick={clearAll}>Clear All Filters</button>
            </div>
          ) : (
            <div className="product-grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
              {products.map((p) => (
                <ProductCard key={p.id} product={p} onQuickView={setQuickViewProduct} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 34, flexWrap: 'wrap' }}>
              {Array.from({ length: totalPages }).map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => updateFilter('page', String(idx))}
                  className={filters.page === idx ? 'btn btn-primary btn-sm' : 'btn btn-ghost btn-sm'}
                >
                  {idx + 1}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
    </div>
  );
}
