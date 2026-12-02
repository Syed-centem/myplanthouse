import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Leaf, Search, ShoppingBag, Heart, User, ShieldCheck, Menu, X, ArrowUpRight } from 'lucide-react';
import api from '../../api/client';
import BotanicalImage from '../common/BotanicalImage';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatINR } from '../../utils/format';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { cart, wishlistIds, setDrawerOpen } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchWrapRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('/products', { params: { q, size: 5 } });
        setSuggestions(data.content || []);
      } catch {
        setSuggestions([]);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchFocused(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop');
    setMobileOpen(false);
  };

  return (
    <>
      <div className="announcement-bar no-print">
        Complimentary Eco-Crate Shipping above ₹999 · Use code <strong>GREEN20</strong> for 20% off your botanical order
      </div>

      <header className="navbar no-print">
        <div className="container navbar-inner">
          <Link to="/" className="brand-logo">
            <span
              style={{
                width: 38,
                height: 38,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, var(--forest) 0%, var(--accent) 100%)',
                color: 'var(--white)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(27,67,50,0.22)'
              }}
            >
              <Leaf size={18} />
            </span>
            <span>MyPlantHouse</span>
          </Link>

          <nav className="nav-links" aria-label="Primary">
            <NavLink to="/shop" end>Shop All</NavLink>
            <NavLink to="/shop?category=indoor-plants">Indoor</NavLink>
            <NavLink to="/shop?category=outdoor-plants">Outdoor</NavLink>
            <NavLink to="/shop?category=ceramic-planters">Planters</NavLink>
            <NavLink to="/shop?category=fertilizers">Soil & Care</NavLink>
            {isAdmin && (
              <NavLink to="/admin" style={{ color: 'var(--terracotta)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ShieldCheck size={15} /> Admin
              </NavLink>
            )}
          </nav>

          <form className="nav-search" ref={searchWrapRef} onSubmit={handleSearchSubmit}>
            <Search size={16} className="nav-search-icon" />
            <input
              type="search"
              placeholder="Search Monstera, Hibiscus, LECA..."
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
              aria-label="Search botanical catalog"
            />

            {searchFocused && suggestions.length > 0 && (
              <div className="search-dropdown">
                {suggestions.map((item) => (
                  <Link
                    key={item.id}
                    to={`/product/${item.slug}`}
                    className="search-dropdown-item"
                    onClick={() => {
                      setSearchFocused(false);
                      setSearchQuery('');
                    }}
                  >
                    <div style={{ width: 40, height: 46, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: 'var(--cream-dark)' }}>
                      <BotanicalImage src={item.primaryImageUrl} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--forest-deep)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--ink-muted)' }}>{item.categoryName}</div>
                    </div>
                    <span style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--forest)' }}>{formatINR(item.basePrice)}</span>
                  </Link>
                ))}
                <button
                  type="submit"
                  style={{
                    width: '100%',
                    marginTop: 4,
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'var(--sage-soft)',
                    color: 'var(--forest)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6
                  }}
                >
                  See all results for "{searchQuery.trim()}" <ArrowUpRight size={14} />
                </button>
              </div>
            )}
          </form>

          <div className="nav-actions">
            <Link to={isAuthenticated ? '/account?tab=wishlist' : '/auth'} className="icon-btn" aria-label="Wishlist" title="Wishlist">
              <Heart size={18} />
              {wishlistIds.size > 0 && <span className="icon-badge">{wishlistIds.size}</span>}
            </Link>

            <Link
              to={isAuthenticated ? '/account' : '/auth'}
              className="icon-btn"
              aria-label="Account"
              title={isAuthenticated ? user.fullName : 'Sign In'}
            >
              <User size={18} />
            </Link>

            <button
              type="button"
              className="icon-btn"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open botanical bag"
              title="Open Bag"
            >
              <ShoppingBag size={18} />
              {cart.totalItems > 0 && <span className="icon-badge">{cart.totalItems}</span>}
            </button>

            <button
              type="button"
              className="icon-btn mobile-only"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div style={{ background: 'var(--cream)', borderTop: '1px solid var(--border)', padding: '16px 24px 24px' }}>
            <form onSubmit={handleSearchSubmit} style={{ marginBottom: 14 }}>
              <input
                className="input"
                type="search"
                placeholder="Search plants, planters & care..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </form>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12, fontWeight: 600 }}>
              <Link to="/shop" onClick={() => setMobileOpen(false)}>Shop All Botanicals</Link>
              <Link to="/shop?category=indoor-plants" onClick={() => setMobileOpen(false)}>Indoor Plants</Link>
              <Link to="/shop?category=outdoor-plants" onClick={() => setMobileOpen(false)}>Outdoor Plants</Link>
              <Link to="/shop?category=ceramic-planters" onClick={() => setMobileOpen(false)}>Ceramic Planters</Link>
              <Link to="/shop?category=fertilizers" onClick={() => setMobileOpen(false)}>Fertilizers & Soil</Link>
              <Link to={isAuthenticated ? '/account' : '/auth'} onClick={() => setMobileOpen(false)}>
                {isAuthenticated ? `Account (${user.fullName})` : 'Sign In / Join'}
              </Link>
              {isAdmin && (
                <Link to="/admin" style={{ color: 'var(--terracotta)' }} onClick={() => setMobileOpen(false)}>
                  Admin Dashboard
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
