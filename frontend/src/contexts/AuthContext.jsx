import React, { createContext, useState, useEffect, useContext } from 'react';
import { safeStorage } from '../utils/storage';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(safeStorage.getItem('token') || null);
  const [theme, setTheme] = useState(safeStorage.getItem('theme') || 'dark');
  const [loading, setLoading] = useState(true);

  // Sync theme to HTML attribute
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    safeStorage.setItem('theme', theme);
  }, [theme]);

  // Verify session on startup
  useEffect(() => {
    const verifySession = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch('http://localhost:5000/api/auth/verify', {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });

        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          // Token expired or invalid
          logout();
        }
      } catch (err) {
        console.error('Session verification failed:', err);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, [token]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleAuthResponse = (data) => {
    safeStorage.setItem('token', data.token);
    setToken(data.token);
    setUser(data.user);
  };

  const loginWithGoogle = async (credential) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ credential, isSimulated: false })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Google login failed');
      }

      const data = await response.json();
      handleAuthResponse(data);
      return data.user;
    } catch (err) {
      console.error('Google login error:', err.message);
      throw err;
    }
  };

  const loginSimulated = async (email, name, avatar) => {
    try {
      const response = await fetch('http://localhost:5000/api/auth/google', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, name, avatar, isSimulated: true })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Simulated login failed');
      }

      const data = await response.json();
      handleAuthResponse(data);
      return data.user;
    } catch (err) {
      console.error('Simulated login error:', err.message);
      throw err;
    }
  };

  const logout = () => {
    safeStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  const value = {
    user,
    token,
    theme,
    loading,
    isAdmin: user?.role === 'admin' || user?.email?.toLowerCase() === 'shrutiyadav062106@gmail.com',
    toggleTheme,
    loginWithGoogle,
    loginSimulated,
    logout
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
