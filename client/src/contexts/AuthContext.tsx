import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { User } from '../types';
import { store } from '../store/store';
import { setUser, setTokens, logout as reduxLogout, setLoading } from '../store/slices/authSlice';
import api from '../services/api';

interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  setUser: (user: User | null) => void;
  verifyPhone: (phoneNumber: string) => Promise<void>;
  updateProfile: (profileData: Partial<User>) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<User | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [loading, setLoadingState] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    const storedUser = localStorage.getItem('user');
    
    if (storedToken && storedUser) {
      const userData = JSON.parse(storedUser);
      setTokenState(storedToken);
      setUserState(userData);
      // Update Redux store if available
      try {
        store.dispatch(setUser(userData));
        store.dispatch(setTokens({ token: storedToken }));
      } catch (e) {
        // Redux not initialized yet
      }
      api.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
    }
    
    setLoadingState(false);
    try {
      store.dispatch(setLoading(false));
    } catch (e) {
      // Redux not initialized yet
    }
  }, []);

  const verifyPhone = async (phoneNumber: string) => {
    const response = await api.post('/auth/verify/request', { phoneNumber });
    return response.data;
  };

  const updateProfile = async (profileData: Partial<User>) => {
    const response = await api.put('/user/profile', profileData);
    const updatedUser = response.data.data || response.data.user;
    
    setUserState(updatedUser);
    try {
      store.dispatch(setUser(updatedUser));
    } catch (e) {
      // Redux not initialized
    }
    localStorage.setItem('user', JSON.stringify(updatedUser));
  };

  const logout = () => {
    setTokenState(null);
    setUserState(null);
    try {
      store.dispatch(reduxLogout());
    } catch (e) {
      // Redux not initialized
    }
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    delete api.defaults.headers.common['Authorization'];
  };

  const handleSetUser = (userData: User | null) => {
    setUserState(userData);
    if (userData) {
      try {
        store.dispatch(setUser(userData));
      } catch (e) {
        // Redux not initialized
      }
      localStorage.setItem('user', JSON.stringify(userData));
    } else {
      try {
        store.dispatch(reduxLogout());
      } catch (e) {
        // Redux not initialized
      }
      localStorage.removeItem('user');
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, setUser: handleSetUser, verifyPhone, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
