import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api, { getAccessToken, setAccessToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  const mergeGuestCartIfAny = useCallback(async () => {
    try {
      const raw = localStorage.getItem('vl_guest_cart');
      if (!raw) return;
      const items = JSON.parse(raw);
      if (Array.isArray(items) && items.length > 0) {
        await api.post('/cart/merge', {
          items: items.map((i) => ({
            productId: i.productId,
            variantId: i.variantId || null,
            quantity: i.quantity
          }))
        });
        localStorage.removeItem('vl_guest_cart');
      }
    } catch {
      // Ignore merge error silently
    }
  }, []);

  const fetchMe = useCallback(async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      return data;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      if (getAccessToken()) {
        await fetchMe();
      } else {
        try {
          const { data } = await api.post('/auth/refresh');
          setAccessToken(data.accessToken);
          setUser(data.user);
        } catch {
          setUser(null);
        }
      }
      setAuthLoading(false);
    };
    init();
  }, [fetchMe]);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    setAccessToken(data.accessToken);
    setUser(data.user);
    await mergeGuestCartIfAny();
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    setAccessToken(data.accessToken);
    setUser(data.user);
    await mergeGuestCartIfAny();
    return data.user;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout network error
    }
    setAccessToken(null);
    setUser(null);
  };

  const refreshProfile = async () => {
    return await fetchMe();
  };

  const clearSessionLocally = () => {
    setAccessToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ROLE_ADMIN',
        login,
        register,
        logout,
        refreshProfile,
        clearSessionLocally
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
