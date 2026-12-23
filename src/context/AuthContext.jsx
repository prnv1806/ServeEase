import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axiosClient, { setUnauthorizedHandler } from '../api/axiosClient.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const navigate = useNavigate();
  const [token, setToken] = useState(() => localStorage.getItem('serveease_token'));
  const [user, setUser] = useState(() => {
    try {
      const raw = localStorage.getItem('serveease_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('serveease_token')));

  const logout = useCallback(
    (redirect = true) => {
      localStorage.removeItem('serveease_token');
      localStorage.removeItem('serveease_user');
      setToken(null);
      setUser(null);
      if (redirect) {
        const currentPath = window.location.pathname + window.location.search;
        const param =
          currentPath && !currentPath.startsWith('/login')
            ? `?redirectTo=${encodeURIComponent(currentPath)}`
            : '';
        navigate(`/login${param}`, { replace: true });
      }
    },
    [navigate]
  );

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout(true);
    });
  }, [logout]);

  const refreshMe = useCallback(async () => {
    const currentToken = localStorage.getItem('serveease_token');
    if (!currentToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await axiosClient.get('/auth/me');
      const loadedUser = res.data.data.user;
      setUser(loadedUser);
      localStorage.setItem('serveease_user', JSON.stringify(loadedUser));
      return loadedUser;
    } catch {
      logout(false);
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const saveSession = (nextToken, nextUser) => {
    localStorage.setItem('serveease_token', nextToken);
    localStorage.setItem('serveease_user', JSON.stringify(nextUser));
    setToken(nextToken);
    setUser(nextUser);
  };

  const login = async (credentials) => {
    const res = await axiosClient.post('/auth/login', credentials);
    const { token: newToken, user: loggedUser } = res.data.data;
    saveSession(newToken, loggedUser);
    return loggedUser;
  };

  const register = async (payload) => {
    const res = await axiosClient.post('/auth/register', payload);
    const { token: newToken, user: createdUser } = res.data.data;
    saveSession(newToken, createdUser);
    return createdUser;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
