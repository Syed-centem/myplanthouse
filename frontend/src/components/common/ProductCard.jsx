import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, Heart, ShoppingBag, Star, PawPrint, Sun, Sparkles, Scale } from 'lucide-react';
import BotanicalImage from './BotanicalImage';
import { useCart } from '../../context/CartContext';
import { useCompare } from '../../context/CompareContext';
import { formatINR, formatLabel } from '../../utils/format';

export default function ProductCard({ product, onQuickView }) {
  const { addToCart, wishlistIds, toggleWishlist } = useCart();
  const { toggleCompare, isCompared } = useCompare();
  const isWishlisted = wishlistIds.has(product.id);
  const compared = isCompared(product.id);
  const outOfStock = product.stockQuantity <= 0;

  const discountPct =
    product.compareAtPrice && Number(product.compareAtPrice) > Number(product.basePrice)
      ? Math.round(((Number(product.compareAtPrice) - Number(product.basePrice)) / Number(product.compareAtPrice)) * 100)
      : 0;

  return (
    <article className="product-card animate-fade-up">
      <div className="product-img-wrap">
        <Link to={`/product/${product.slug}`}>
          <BotanicalImage src={product.primaryImageUrl} alt={product.name} />
        </Link>

        <div className="product-card-overlay">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-start' }}>
            {product.bestseller && <span className="badge badge-terracotta">Best Seller</span>}
            {product.petFriendly && (
              <span className="badge badge-sage">
                <PawPrint size={11} /> Pet Safe
              </span>
            )}
            {discountPct >= 15 && !product.bestseller && (
              <span className="badge" style={{ background: 'rgba(27,67,50,0.88)', color: '#fff' }}>
                Save {discountPct}%
              </span>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              className="icon-btn"
              style={{
                width: 36,
                height: 36,
                background: isWishlisted ? '#F9E5DE' : 'rgba(255,255,255,0.92)',
                color: isWishlisted ? '#C86D51' : '#1B4332'
              }}
            >
              <Heart size={16} fill={isWishlisted ? '#C86D51' : 'none'} />
            </button>
            <button
              type="button"
              onClick={() => toggleCompare(product)}
              aria-label={compared ? 'Remove from comparison' : 'Add to comparison'}
              title="Compare side-by-side"
              className="icon-btn"
              style={{
                width: 36,
                height: 36,
                background: compared ? 'var(--forest)' : 'rgba(255,255,255,0.92)',
                color: compared ? '#fff' : '#1B4332'
              }}
            >
              <Scale size={15} />
            </button>
          </div>
        </div>

        <div className="product-quick-bar">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ flex: 1 }}
            disabled={outOfStock}
            onClick={() => addToCart(product, product.variants?.[0] || null, 1, true)}
          >
            <ShoppingBag size={14} />
            {outOfStock ? 'Sold Out' : 'Add to Bag'}
          </button>
          {onQuickView && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              style={{ padding: '8px 12px' }}
              onClick={() => onQuickView(product)}
              aria-label="Quick view"
            >
              <Eye size={15} />
            </button>
          )}
        </div>
      </div>

      <div className="product-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '0.74rem', color: 'var(--terracotta)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {product.categoryName}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.78rem', fontWeight: 700, color: 'var(--forest)' }}>
            <Star size={12} fill="#C86D51" color="#C86D51" />
            {Number(product.ratingAvg || 4.8).toFixed(1)}
          </span>
        </div>

        <Link to={`/product/${product.slug}`} className="product-title">
          {product.name}
        </Link>

        {product.botanicalName && (
          <span className="product-botanical">{product.botanicalName}</span>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 2 }}>
          {product.sunlight !== 'NOT_APPLICABLE' && (
            <span className="badge badge-cream">
              <Sun size={10} /> {formatLabel(product.sunlight)}
            </span>
          )}
          {product.airPurifying && (
            <span className="badge badge-cream">
              <Sparkles size={10} /> Air Purifying
            </span>
          )}
          {product.variants?.length > 1 && (
            <span className="badge badge-cream">{product.variants.length} Options</span>
          )}
        </div>

        <div className="price-row">
          <span className="price-current">{formatINR(product.basePrice)}</span>
          {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.basePrice) && (
            <span className="price-compare">{formatINR(product.compareAtPrice)}</span>
          )}
        </div>
      </div>
    </article>
  );
}
