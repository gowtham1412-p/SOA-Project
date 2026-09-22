import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  // Restore authenticated session from localStorage on initial app load
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem('starlight_token');
      const storedUser = localStorage.getItem('starlight_user');

      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (err) {
      console.error('Failed to restore authentication session:', err);
      localStorage.removeItem('starlight_token');
      localStorage.removeItem('starlight_user');
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Log in user, store JWT token and user profile into state and localStorage
   */
  const login = async (email, password) => {
    try {
      const data = await authApi.login({ email, password });
      // Gateway user-service returns: { token, tokenType, userId, name, email, role, message }
      const authToken = data.token;
      const userProfile = {
        userId: data.userId,
        name: data.name,
        email: data.email,
        role: data.role ? data.role.toUpperCase() : 'USER',
      };

      // Save credentials in browser storage
      localStorage.setItem('starlight_token', authToken);
      localStorage.setItem('starlight_user', JSON.stringify(userProfile));

      setToken(authToken);
      setUser(userProfile);

      return { success: true, data };
    } catch (error) {
      console.error('Login error:', error);
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Invalid email or password. Please verify your credentials.';
      return { success: false, message };
    }
  };

  /**
   * Register a new user (role: 'USER' or 'ADMIN')
   */
  const register = async (name, email, password, role = 'USER') => {
    try {
      const data = await authApi.register({ name, email, password, role });
      return { success: true, data };
    } catch (error) {
      console.error('Registration error:', error);
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        'Registration failed. Please check your information and try again.';
      return { success: false, message };
    }
  };

  /**
   * Log out user, purge localStorage, and reset state
   */
  const logout = () => {
    localStorage.removeItem('starlight_token');
    localStorage.removeItem('starlight_user');
    setToken(null);
    setUser(null);
  };

  const isAuthenticated = Boolean(token && user);
  const isAdmin = user?.role === 'ADMIN';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        loading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook for convenient consumption of AuthContext
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
