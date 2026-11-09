import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, Business } from '../types';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  business: Business | null;
  token: string | null;
  loading: boolean;
  login: (token: string, userData: User) => Promise<void>;
  register: (token: string, userData: User) => Promise<void>;
  logout: () => void;
  refreshBusiness: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [business, setBusiness] = useState<Business | null>(null);
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('secure_pilot_token'));
  const [loading, setLoading] = useState(true);

  const fetchProfile = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setBusiness(data.business);
    } catch (err) {
      console.error('Session expired or error loading profile:', err);
      logout();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchProfile();
    } else {
      setLoading(false);
    }
  }, [token]);

  const login = async (newToken: string, userData: User) => {
    localStorage.setItem('secure_pilot_token', newToken);
    setToken(newToken);
    setUser(userData);
    await fetchProfile();
  };

  const register = async (newToken: string, userData: User) => {
    localStorage.setItem('secure_pilot_token', newToken);
    setToken(newToken);
    setUser(userData);
    await fetchProfile();
  };

  const logout = () => {
    localStorage.removeItem('secure_pilot_token');
    setToken(null);
    setUser(null);
    setBusiness(null);
  };

  const refreshBusiness = async () => {
    try {
      const biz = await api.getBusiness();
      setBusiness(biz);
    } catch (err) {
      console.error('Error refreshing business:', err);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        token,
        loading,
        login,
        register,
        logout,
        refreshBusiness,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
