import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { apiRequest, ApiError } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [serverSettings, setServerSettings] = useState(null);
  const [authStatus, setAuthStatus] = useState({
    hasUser: null,
    registrationOpen: null,
    apiReachable: true,
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchAuthStatus = useCallback(async () => {
    try {
      const status = await apiRequest('/auth/status');
      setAuthStatus({
        hasUser: Boolean(status.hasUser),
        registrationOpen: Boolean(status.registrationOpen),
        apiReachable: true,
      });
      return status;
    } catch {
      setAuthStatus((prev) => ({ ...prev, apiReachable: false }));
      return null;
    }
  }, []);

  const refreshAuth = useCallback(async () => {
    setIsLoading(true);
    try {
      const [meRes] = await Promise.allSettled([
        apiRequest('/auth/me'),
        fetchAuthStatus(),
      ]);

      if (meRes.status === 'fulfilled' && meRes.value?.user) {
        setUser(meRes.value.user);
        setServerSettings(meRes.value.settings || null);
      } else {
        setUser(null);
        setServerSettings(null);
        if (meRes.status === 'rejected' && meRes.reason instanceof ApiError) {
          if (meRes.reason.code === 'NETWORK_ERROR') {
            setAuthStatus((prev) => ({ ...prev, apiReachable: false }));
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, [fetchAuthStatus]);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const register = useCallback(async ({ email, password, fullName, timezone }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { email, password, fullName, timezone },
    });
    setUser(data.user);
    setServerSettings(data.user?.settings || null);
    setAuthStatus({ hasUser: true, registrationOpen: false, apiReachable: true });
    return data.user;
  }, []);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setUser(data.user);
    setAuthStatus((prev) => ({ ...prev, hasUser: true, registrationOpen: false, apiReachable: true }));
    try {
      const settingsRes = await apiRequest('/settings');
      setServerSettings(settingsRes.settings || null);
    } catch {
      // Optional follow-up load
    }
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
      setServerSettings(null);
    }
  }, []);

  const updateProfile = useCallback(async (patch) => {
    const data = await apiRequest('/profile', {
      method: 'PATCH',
      body: patch,
    });
    setUser(data.profile);
    return data.profile;
  }, []);

  const updateServerSettings = useCallback(async (patch) => {
    const data = await apiRequest('/settings', {
      method: 'PATCH',
      body: patch,
    });
    setServerSettings(data.settings);
    return data.settings;
  }, []);

  const value = useMemo(
    () => ({
      user,
      serverSettings,
      authStatus,
      isAuthenticated: Boolean(user),
      isLoading,
      register,
      login,
      logout,
      refreshAuth,
      fetchAuthStatus,
      updateProfile,
      updateServerSettings,
    }),
    [
      user,
      serverSettings,
      authStatus,
      isLoading,
      register,
      login,
      logout,
      refreshAuth,
      fetchAuthStatus,
      updateProfile,
      updateServerSettings,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
