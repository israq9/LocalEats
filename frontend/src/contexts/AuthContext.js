import React, { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(localStorage.getItem('token'));

  // Set axios default headers
  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  // Check if user is logged in on app start
  useEffect(() => {
    const checkAuth = async () => {
      if (token) {
        try {
          const accountType = localStorage.getItem('accountType') || 'user';
          const endpoint = accountType === 'restaurant' 
            ? 'http://localhost:5001/api/restaurant-auth/me'
            : 'http://localhost:5001/api/auth/me';
            
          const response = await axios.get(endpoint);
          const userData = accountType === 'restaurant' ? response.data.restaurant : response.data.user;
          setUser({ ...userData, accountType });
        } catch (error) {
          console.error('Auth check failed:', error);
          logout();
        }
      }
      setLoading(false);
    };

    checkAuth();
  }, [token]);

  const login = async (email, password, accountType = 'user') => {
    try {
      const endpoint = accountType === 'restaurant' 
        ? 'http://localhost:5001/api/restaurant-auth/login'
        : 'http://localhost:5001/api/auth/login';
        
      const response = await axios.post(endpoint, {
        email,
        password,
      });

      const { token: newToken } = response.data;
      const userData = accountType === 'restaurant' ? response.data.restaurant : response.data.user;
      
      localStorage.setItem('token', newToken);
      localStorage.setItem('accountType', accountType);
      setToken(newToken);
      setUser({ ...userData, accountType });
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Login failed' 
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post('http://localhost:5001/api/auth/register', userData);
      
      const { token: newToken, user: newUser } = response.data;
      
      localStorage.setItem('token', newToken);
      localStorage.setItem('accountType', 'user');
      setToken(newToken);
      setUser({ ...newUser, accountType: 'user' });
      
      return { success: true };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Registration failed' 
      };
    }
  };

  const registerRestaurant = async (restaurantData) => {
    try {
      const response = await axios.post('http://localhost:5001/api/restaurant-auth/register', restaurantData);
      
      const { token: newToken, restaurant: newRestaurant } = response.data;
      
      localStorage.setItem('token', newToken);
      localStorage.setItem('accountType', 'restaurant');
      setToken(newToken);
      setUser({ ...newRestaurant, accountType: 'restaurant' });
      
      return { success: true, message: response.data.message };
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.message || 'Restaurant registration failed' 
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('accountType');
    setToken(null);
    setUser(null);
    delete axios.defaults.headers.common['Authorization'];
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
  };

  const value = {
    user,
    token,
    loading,
    login,
    register,
    registerRestaurant,
    logout,
    updateUser,
    isAuthenticated: !!user,
    isAdmin: user?.userType === 'admin',
    isRestaurant: user?.accountType === 'restaurant',
    isFoodie: user?.userType === 'foodie',
    isInfluencer: user?.isInfluencer || false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
