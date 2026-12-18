import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchMeApi,
  googleLoginApi,
  loginUserApi,
  logoutUserApi,
  registerUserApi,
} from '../services/authApi';
import { setStoredAuthToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetchMeApi();
      setUser(res?.data?.user || null);
      return res?.data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const register = async (payload) => {
    const res = await registerUserApi(payload);
    if (res?.data?.token) {
      setStoredAuthToken(res.data.token);
    }
    setUser(res?.data?.user || null);
    return res;
  };

  const login = async (payload) => {
    const res = await loginUserApi(payload);
    if (res?.data?.token) {
      setStoredAuthToken(res.data.token);
    }
    setUser(res?.data?.user || null);
    return res;
  };

  const loginWithGoogle = async (credential) => {
    const res = await googleLoginApi(credential);
    if (res?.data?.token) {
      setStoredAuthToken(res.data.token);
    }
    setUser(res?.data?.user || null);
    return res;
  };

  const logout = async () => {
    try {
      await logoutUserApi();
    } finally {
      setStoredAuthToken('');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        register,
        login,
        loginWithGoogle,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
