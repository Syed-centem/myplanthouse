import React, { createContext, useCallback, useContext, useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, X, ArrowRight } from 'lucide-react';
import { useToast } from './ToastContext';

const CompareContext = createContext(null);

export function CompareProvider({ children }) {
  const { showToast } = useToast();

  const [compareList, setCompareList] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('mph_compare') || '[]');
    } catch {
      return [];
    }
  });

  const [recentlyViewed, setRecentlyViewed] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('mph_recently_viewed') || '[]');
    } catch {
      return [];
    }
  });

  const persistCompare = (items) => {
    setCompareList(items);
    localStorage.setItem('mph_compare', JSON.stringify(items));
  };

  const toggleCompare = useCallback(
    (product) => {
      const exists = compareList.some((p) => p.id === product.id);
      if (exists) {
        persistCompare(compareList.filter((p) => p.id !== product.id));
        showToast(`${product.name} removed from comparison.`, 'info');
        return;
      }
      if (compareList.length >= 3) {
        showToast('You can compare up to 3 botanical items side by side.', 'info');
        return;
      }
      persistCompare([...compareList, product]);
      showToast(`${product.name} added to side-by-side comparator.`);
    },
    [compareList, showToast]
  );

  const removeFromCompare = (id) => {
    persistCompare(compareList.filter((p) => p.id !== id));
  };

  const clearCompare = () => persistCompare([]);

  const isCompared = (id) => compareList.some((p) => p.id === id);

  const trackRecentlyViewed = useCallback((product) => {
    if (!product?.id) return;
    setRecentlyViewed((prev) => {
      const summary = {
        id: product.id,
        name: product.name,
        slug: product.slug,
        botanicalName: product.botanicalName,
        basePrice: product.basePrice,
        compareAtPrice: product.compareAtPrice,
        stockQuantity: product.stockQuantity,
        categoryName: product.categoryName,
        categorySlug: product.categorySlug,
        sunlight: product.sunlight,
        watering: product.watering,
        petFriendly: product.petFriendly,
        airPurifying: product.airPurifying,
        plantSize: product.plantSize,
        careLevel: product.careLevel,
        ratingAvg: product.ratingAvg,
        primaryImageUrl: product.primaryImageUrl,
        variants: product.variants || []
      };
      const next = [summary, ...prev.filter((p) => p.id !== product.id)].slice(0, 8);
      localStorage.setItem('mph_recently_viewed', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <CompareContext.Provider
      value={{
        compareList,
        recentlyViewed,
        toggleCompare,
        removeFromCompare,
        clearCompare,
        isCompared,
        trackRecentlyViewed
      }}
    >
      {children}

      {compareList.length > 0 && (
        <div
          className="no-print"
          style={{
            position: 'fixed',
            bottom: 22,
            left: 22,
            zIndex: 55,
            background: 'var(--forest-deep)',
            color: '#fff',
            padding: '10px 16px',
            borderRadius: 999,
            boxShadow: 'var(--shadow-lg)',
            display: 'flex',
            alignItems: 'center',
            gap: 12
          }}
        >
          <Scale size={16} color="#F4B9A6" />
          <span style={{ fontSize: '0.84rem', fontWeight: 600 }}>
            Compare ({compareList.length}/3)
          </span>
          <Link to="/compare" className="btn btn-terracotta btn-sm" style={{ padding: '6px 14px', fontSize: '0.78rem' }}>
            View Matrix <ArrowRight size={13} />
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear compare list"
            style={{ background: 'none', border: 'none', color: 'rgba(255,255,255,0.75)', padding: 2 }}
          >
            <X size={15} />
          </button>
        </div>
      )}
    </CompareContext.Provider>
  );
}

export const useCompare = () => useContext(CompareContext);
