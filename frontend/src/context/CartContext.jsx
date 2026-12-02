import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { extractErrorMessage } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const FREE_SHIPPING_THRESHOLD = 999;

export function CartProvider({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  const { showToast } = useToast();

  const [cart, setCart] = useState({
    items: [],
    totalItems: 0,
    subtotal: 0,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    remainingForFreeShipping: FREE_SHIPPING_THRESHOLD
  });
  const [wishlistIds, setWishlistIds] = useState(new Set());
  const [wishlistItems, setWishlistItems] = useState([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [appliedCoupon, setAppliedCoupon] = useState(null);

  const computeGuestCartState = useCallback((rawItems) => {
    const subtotal = rawItems.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
    const totalItems = rawItems.reduce((sum, i) => sum + i.quantity, 0);
    return {
      items: rawItems,
      totalItems,
      subtotal,
      freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
      remainingForFreeShipping: Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
    };
  }, []);

  const refreshCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        const { data } = await api.get('/cart');
        setCart(data);
      } catch {
        // Keep current cart state if request fails
      }
    } else {
      try {
        const raw = JSON.parse(localStorage.getItem('vl_guest_cart') || '[]');
        setCart(computeGuestCartState(raw));
      } catch {
        setCart(computeGuestCartState([]));
      }
    }
  }, [isAuthenticated, computeGuestCartState]);

  const refreshWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlistItems([]);
      setWishlistIds(new Set());
      return;
    }
    try {
      const { data } = await api.get('/wishlist');
      setWishlistItems(data);
      setWishlistIds(new Set(data.map((w) => w.productId)));
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!authLoading) {
      refreshCart();
      refreshWishlist();
    }
  }, [authLoading, isAuthenticated, refreshCart, refreshWishlist]);

  const addToCart = async (product, variant = null, quantity = 1, openDrawer = true) => {
    const selectedVariant = variant || product.variants?.[0] || null;
    if (isAuthenticated) {
      try {
        const { data } = await api.post('/cart/items', {
          productId: product.id,
          variantId: selectedVariant?.id || null,
          quantity
        });
        setCart(data);
        showToast(`${product.name} added to your botanical bag.`);
        if (openDrawer) setDrawerOpen(true);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }

    const raw = JSON.parse(localStorage.getItem('vl_guest_cart') || '[]');
    const variantId = selectedVariant?.id || null;
    const unitPrice = selectedVariant ? Number(selectedVariant.finalPrice) : Number(product.basePrice);
    const variantLabel = selectedVariant
      ? `${selectedVariant.sizeLabel} · ${selectedVariant.planterOption}`
      : 'Standard';
    const availableStock = selectedVariant ? selectedVariant.stockQuantity : product.stockQuantity;

    if (availableStock <= 0) {
      showToast('This item is currently out of stock.', 'error');
      return;
    }

    const existingIdx = raw.findIndex((i) => i.productId === product.id && (i.variantId || null) === variantId);
    if (existingIdx >= 0) {
      raw[existingIdx].quantity = Math.min(availableStock, raw[existingIdx].quantity + quantity);
      raw[existingIdx].lineTotal = raw[existingIdx].quantity * Number(raw[existingIdx].unitPrice);
    } else {
      raw.unshift({
        id: `guest-${Date.now()}-${Math.random()}`,
        productId: product.id,
        productSlug: product.slug,
        productName: product.name,
        primaryImageUrl: product.primaryImageUrl,
        variantId,
        variantLabel,
        unitPrice,
        quantity,
        lineTotal: unitPrice * quantity,
        availableStock
      });
    }
    localStorage.setItem('vl_guest_cart', JSON.stringify(raw));
    setCart(computeGuestCartState(raw));
    showToast(`${product.name} added to your botanical bag.`);
    if (openDrawer) setDrawerOpen(true);
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity < 1) return removeFromCart(itemId);
    if (isAuthenticated) {
      try {
        const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
        setCart(data);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }

    const raw = JSON.parse(localStorage.getItem('vl_guest_cart') || '[]');
    const next = raw.map((item) =>
      item.id === itemId
        ? { ...item, quantity: Math.min(item.availableStock || 20, quantity), lineTotal: Math.min(item.availableStock || 20, quantity) * Number(item.unitPrice) }
        : item
    );
    localStorage.setItem('vl_guest_cart', JSON.stringify(next));
    setCart(computeGuestCartState(next));
  };

  const removeFromCart = async (itemId) => {
    if (isAuthenticated) {
      try {
        const { data } = await api.delete(`/cart/items/${itemId}`);
        setCart(data);
      } catch (err) {
        showToast(extractErrorMessage(err), 'error');
      }
      return;
    }
    const raw = JSON.parse(localStorage.getItem('vl_guest_cart') || '[]');
    const next = raw.filter((item) => item.id !== itemId);
    localStorage.setItem('vl_guest_cart', JSON.stringify(next));
    setCart(computeGuestCartState(next));
  };

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save plants to your wishlist.', 'info');
      return;
    }
    try {
      if (wishlistIds.has(productId)) {
        const { data } = await api.delete(`/wishlist/${productId}`);
        setWishlistItems(data);
        setWishlistIds(new Set(data.map((w) => w.productId)));
        showToast('Removed from wishlist.', 'info');
      } else {
        const { data } = await api.post(`/wishlist/${productId}`);
        setWishlistItems(data);
        setWishlistIds(new Set(data.map((w) => w.productId)));
        showToast('Saved to your botanical wishlist.');
      }
    } catch (err) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  const applyPromoCode = async (code, deliveryMethod = 'STANDARD') => {
    const { data } = await api.post('/coupons/apply', {
      code,
      subtotal: cart.subtotal,
      deliveryMethod
    });
    setAppliedCoupon(data);
    return data;
  };

  const clearCoupon = () => setAppliedCoupon(null);

  return (
    <CartContext.Provider
      value={{
        cart,
        wishlistItems,
        wishlistIds,
        drawerOpen,
        setDrawerOpen,
        appliedCoupon,
        setAppliedCoupon,
        applyPromoCode,
        clearCoupon,
        addToCart,
        updateQuantity,
        removeFromCart,
        refreshCart,
        refreshWishlist,
        toggleWishlist
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
