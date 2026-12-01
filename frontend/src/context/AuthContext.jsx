import React, { createContext, useContext, useEffect, useState } from 'react';
import { authApi, getStoredToken } from '../services/api';

const AuthContext = createContext(null);

function readStoredUser() {
  const raw = localStorage.getItem('grv_user') || sessionStorage.getItem('grv_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  useEffect(() => {
    const token = getStoredToken();
    if (!token) {
      setLoading(false);
      return;
    }
    authApi
      .getProfile()
      .then((res) => {
        setUser(res.data);
        const storage = localStorage.getItem('grv_token') ? localStorage : sessionStorage;
        storage.setItem('grv_user', JSON.stringify(res.data));
      })
      .catch(() => {
        clearAuthStorage();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  function clearAuthStorage() {
    localStorage.removeItem('grv_token');
    localStorage.removeItem('grv_user');
    sessionStorage.removeItem('grv_token');
    sessionStorage.removeItem('grv_user');
  }

  function saveAuthSession(authData, rememberMe = true) {
    clearAuthStorage();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem('grv_token', authData.token);
    storage.setItem('grv_user', JSON.stringify(authData.user));
    setUser(authData.user);
  }

  async function login(credentials) {
    const res = await authApi.login(credentials);
    saveAuthSession(res.data, Boolean(credentials.rememberMe));
    return res.data.user;
  }

  async function register(payload) {
    const res = await authApi.register(payload);
    saveAuthSession(res.data, true);
    return res.data.user;
  }

  async function logout() {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on stateless logout
    }
    clearAuthStorage();
    setUser(null);
  }

  function updateStoredUser(updatedUser) {
    setUser(updatedUser);
    const storage = localStorage.getItem('grv_token') ? localStorage : sessionStorage;
    storage.setItem('grv_user', JSON.stringify(updatedUser));
  }

  function getDashboardPath(role = user?.role) {
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'OFFICER') return '/officer/dashboard';
    return '/citizen/dashboard';
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        updateStoredUser,
        getDashboardPath,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
