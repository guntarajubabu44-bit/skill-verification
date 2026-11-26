import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEMO_DATA_ENABLED } from '../config/dataMode.js';

export const normalizeRole = (role) => {
  if (!role) return 'patient';
  const r = String(role).toLowerCase();
  if (['admin', 'district_admin', 'super_admin'].includes(r)) return 'admin';
  if (['doctor', 'mo', 'specialist', 'oncologist'].includes(r)) return 'doctor';
  if (['staff', 'vhw', 'asha', 'anm', 'diagnostic_staff', 'navigator', 'hospital_manager'].includes(r)) return 'staff';
  if (['patient', 'citizen'].includes(r)) return 'patient';
  return r;
};

const AuthContext = createContext({
  user: null,
  isAuthenticated: false,
  normalizedRole: 'patient',
  login: () => {},
  logout: () => {},
  hasRole: () => false,
});

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const cached = window.sessionStorage?.getItem('aarogya_user') || window.localStorage?.getItem('aarogya_user');
        const token = window.localStorage?.getItem('aarogya_token');
        if (!DEMO_DATA_ENABLED && (!token || token.startsWith('demo-jwt-'))) {
          window.sessionStorage?.removeItem('aarogya_user');
          window.localStorage?.removeItem('aarogya_user');
          window.localStorage?.removeItem('aarogya_token');
          return null;
        }
        return cached ? JSON.parse(cached) : null;
      }
    } catch (e) {
      return null;
    }
    return null;
  });

  const normalizedRole = normalizeRole(user?.role);

  const login = (userData) => {
    const token = userData?.accessToken || (DEMO_DATA_ENABLED ? `demo-jwt-${userData?.role || 'user'}-token` : null);
    if (!token) {
      throw new Error('Authentication requires a valid server-issued access token.');
    }
    setUser(userData);
    try {
      if (typeof window !== 'undefined') {
        const userStr = JSON.stringify(userData);
        window.sessionStorage?.setItem('aarogya_user', userStr);
        window.localStorage?.setItem('aarogya_user', userStr);
        window.localStorage?.setItem('aarogya_token', token);
      }
    } catch (e) {
      // Storage safety
    }
  };

  const logout = () => {
    setUser(null);
    try {
      if (typeof window !== 'undefined') {
        window.sessionStorage?.clear();
        window.localStorage?.removeItem('aarogya_token');
        window.localStorage?.removeItem('aarogya_user');

        // Clear sensitive clinical tokens and cached drafts from localStorage
        const preserveKeys = [
          'aarogya_language',
          'aarogya_text_size',
          'aarogya_high_contrast',
          'aarogya_voice_guidance',
        ];
        const keysToRemove = [];
        for (let i = 0; i < (window.localStorage?.length || 0); i++) {
          const key = window.localStorage.key(i);
          if (key && !preserveKeys.includes(key)) {
            keysToRemove.push(key);
          }
        }
        keysToRemove.forEach((k) => window.localStorage.removeItem(k));
      }
    } catch (e) {
      // Storage access safety
    }
  };

  const hasRole = (role) => {
    if (!user) return false;
    const userRole = (user.role || '').toLowerCase();
    const userNorm = normalizedRole;

    if (Array.isArray(role)) {
      return role.some((r) => {
        const target = String(r).toLowerCase();
        return target === userRole || target === userNorm;
      });
    }

    const target = String(role).toLowerCase();
    return target === userRole || target === userNorm;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        normalizedRole,
        login,
        logout,
        hasRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
