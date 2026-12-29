import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  apiRequest,
  clearSession,
  getCurrentUser,
  getRefreshToken,
  getSessionSnapshot,
  onAuthChange,
  onSessionExpired,
  setAccessToken,
  setCurrentUser,
  setRefreshToken,
} from './api';
import { navigate } from '../router';

const AuthContext = createContext(null);

export function AuthProvider({ children, onExpired }) {
  const [session, setSession] = useState(() => getSessionSnapshot());
  const [profileLoading, setProfileLoading] = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  // Keep React state synced with api.js session changes & cross-tab localStorage changes
  useEffect(() => {
    const unsubscribe = onAuthChange((next) => {
      setSession(next);
      if (next.isAuthenticated) {
        setSessionExpired(false);
      }
    });

    const onStorage = (e) => {
      if (
        e.key === 'turn_and_burn_access_token' ||
        e.key === 'turn_and_burn_refresh_token' ||
        e.key === 'turn_and_burn_user' ||
        e.key === null
      ) {
        setSession(getSessionSnapshot());
      }
    };
    window.addEventListener('storage', onStorage);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  // Handle expired sessions globally
  useEffect(() => {
    return onSessionExpired(() => {
      setSessionExpired(true);
      const hashPath = (window.location.hash || '').replace(/^#/, '') || '/';
      const isProtectedRoute = hashPath.startsWith('/app') || hashPath.startsWith('/host');
      if (isProtectedRoute) {
        navigate('/');
      }
      if (typeof onExpiredRef.current === 'function') {
        onExpiredRef.current();
      }
    });
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getSessionSnapshot().isAuthenticated) return null;
    setProfileLoading(true);
    try {
      const res = await apiRequest('/users/me');
      const profile = res?.data?.user || res?.data || null;
      if (profile && typeof profile === 'object') {
        setCurrentUser(profile);
        return profile;
      }
      return null;
    } catch {
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  // Hydrate full profile from server when authenticated on initial load
  useEffect(() => {
    if (session.isAuthenticated && !session.user) {
      refreshProfile();
    }
  }, [session.isAuthenticated, session.user, refreshProfile]);

  const setProfile = useCallback((nextUser) => {
    setCurrentUser(nextUser || null);
  }, []);

  const patchProfile = useCallback((patch) => {
    const current = getCurrentUser() || {};
    const merged = { ...current, ...patch };
    setCurrentUser(merged);
    return merged;
  }, []);

  const setSessionTokens = useCallback(({ accessToken, refreshToken, user }) => {
    if (accessToken) setAccessToken(accessToken);
    if (refreshToken) setRefreshToken(refreshToken);
    if (user) setCurrentUser(user);
    setSessionExpired(false);
  }, []);

  const logout = useCallback(async () => {
    try {
      const refreshToken = getRefreshToken();
      if (refreshToken) {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: { refreshToken },
        }).catch(() => {});
      }
    } catch {
      // ignore network error during logout
    } finally {
      clearSession();
      setSessionExpired(false);
      navigate('/');
    }
  }, []);

  const clearExpiredNotice = useCallback(() => {
    setSessionExpired(false);
  }, []);

  const value = useMemo(
    () => ({
      user: session.user,
      accessToken: session.accessToken,
      isAuthenticated: session.isAuthenticated,
      profileLoading,
      sessionExpired,
      refreshProfile,
      setProfile,
      patchProfile,
      setSessionTokens,
      logout,
      clearExpiredNotice,
    }),
    [
      session,
      profileLoading,
      sessionExpired,
      refreshProfile,
      setProfile,
      patchProfile,
      setSessionTokens,
      logout,
      clearExpiredNotice,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>');
  }
  return ctx;
}
