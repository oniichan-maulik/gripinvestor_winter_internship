/**
 * API Service
 * Handles all API communication with the backend
 */

import axios from 'axios';
import toast from 'react-hot-toast';

// Create axios instance
const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response) {
      const { status, data } = error.response;
      
      switch (status) {
        case 401:
          // A rejected login is not an expired session: show why and stay on the page
          if (error.config.url === '/api/auth/login') {
            toast.error(data.message);
            break;
          }
          // Unauthorized - clear token and redirect to login
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          if (typeof window !== 'undefined') {
            window.location.href = '/auth/login';
          }
          break;
        case 403:
          toast.error('Access denied. You do not have permission to perform this action.');
          break;
        case 404:
          toast.error('Resource not found.');
          break;
        case 422:
          // Validation errors
          if (data.errors && Array.isArray(data.errors)) {
            data.errors.forEach(err => {
              toast.error(err.msg || err.message);
            });
          } else {
            toast.error(data.message || 'Validation failed.');
          }
          break;
        case 429:
          toast.error('Too many requests. Please try again later.');
          break;
        case 500:
          toast.error('Server error. Please try again later.');
          break;
        default:
          toast.error(data.errors?.[0]?.msg || data.message || 'An error occurred.');
      }
    } else if (error.request) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error('An unexpected error occurred.');
    }
    
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  // Register user
  register: async (userData) => {
    const response = await api.post('/api/auth/register', userData);
    return response.data;
  },

  // Login user
  login: async (credentials) => {
    const response = await api.post('/api/auth/login', credentials);
    return response.data;
  },

  // Get user profile
  getProfile: async () => {
    const response = await api.get('/api/auth/profile');
    return response.data;
  },

  // Update user profile
  updateProfile: async (profileData) => {
    const response = await api.put('/api/auth/profile', profileData);
    return response.data;
  },

  // Change password
  changePassword: async (passwordData) => {
    const response = await api.put('/api/auth/change-password', passwordData);
    return response.data;
  },

  // Request password reset
  requestPasswordReset: async (email) => {
    const response = await api.post('/api/auth/request-password-reset', { email });
    return response.data;
  },

  // Reset password
  resetPassword: async (token, newPassword) => {
    const response = await api.post(`/api/auth/reset-password/${token}`, { newPassword });
    return response.data;
  },

  // Verify email
  verifyEmail: async (token) => {
    const response = await api.get(`/api/auth/verify-email/${token}`);
    return response.data;
  },

  // Analyze password strength
  analyzePasswordStrength: async (password) => {
    const response = await api.post('/api/auth/analyze-password-strength', { password });
    return response.data;
  },
};

// Products API
export const productsAPI = {
  // Get all products
  getProducts: async (params = {}) => {
    const response = await api.get('/api/products', { params });
    return response.data;
  },

  // Get product by ID
  getProduct: async (id) => {
    const response = await api.get(`/api/products/${id}`);
    return response.data;
  },

  // Get products by category
  getProductsByCategory: async (category, limit = 10) => {
    const response = await api.get(`/api/products/category/${category}`, { params: { limit } });
    return response.data;
  },

  // Get products by risk level
  getProductsByRiskLevel: async (riskLevel, limit = 10) => {
    const response = await api.get(`/api/products/risk-level/${riskLevel}`, { params: { limit } });
    return response.data;
  },

  // Get popular products
  getPopularProducts: async (limit = 10) => {
    const response = await api.get('/api/products/popular', { params: { limit } });
    return response.data;
  },

  // Get AI recommendations
  getRecommendations: async (limit = 5) => {
    const response = await api.get('/api/products/recommendations/ai', { params: { limit } });
    return response.data;
  },

  // Get categories
  getCategories: async () => {
    const response = await api.get('/api/products/categories');
    return response.data;
  },

  // Get risk levels
  getRiskLevels: async () => {
    const response = await api.get('/api/products/risk-levels');
    return response.data;
  },

  // Create product (Admin only)
  createProduct: async (productData) => {
    const response = await api.post('/api/products', productData);
    return response.data;
  },

  // Update product (Admin only)
  updateProduct: async (id, productData) => {
    const response = await api.put(`/api/products/${id}`, productData);
    return response.data;
  },

  // Delete product (Admin only)
  deleteProduct: async (id) => {
    const response = await api.delete(`/api/products/${id}`);
    return response.data;
  },

  // Generate product description (Admin only)
  generateDescription: async (productData) => {
    const response = await api.post('/api/products/generate-description', productData);
    return response.data;
  },
};

// Investments API
export const investmentsAPI = {
  // Create investment
  createInvestment: async (investmentData) => {
    const response = await api.post('/api/investments', investmentData);
    return response.data;
  },

  // Get user investments
  getInvestments: async (params = {}) => {
    const response = await api.get('/api/investments', { params });
    return response.data;
  },

  // Get investment by ID
  getInvestment: async (id) => {
    const response = await api.get(`/api/investments/${id}`);
    return response.data;
  },

  // Get portfolio summary
  getPortfolioSummary: async () => {
    const response = await api.get('/api/investments/portfolio/summary');
    return response.data;
  },

  // Get portfolio insights
  getPortfolioInsights: async () => {
    const response = await api.get('/api/investments/portfolio/insights');
    return response.data;
  },

  // Get investment history
  getInvestmentHistory: async (limit = 50) => {
    const response = await api.get('/api/investments/history', { params: { limit } });
    return response.data;
  },

  // Get portfolio snapshots
  getPortfolioSnapshots: async (days = 30) => {
    const response = await api.get('/api/investments/snapshots', { params: { days } });
    return response.data;
  },

  // Validate investment
  validateInvestment: async (productId, amount) => {
    const response = await api.get('/api/investments/validate', { 
      params: { productId, amount } 
    });
    return response.data;
  },

  // Sell investment
  sellInvestment: async (id) => {
    const response = await api.post(`/api/investments/${id}/sell`);
    return response.data;
  },

  // Get product investment stats (Admin only)
  getProductStats: async (productId) => {
    const response = await api.get(`/api/investments/product/${productId}/stats`);
    return response.data;
  },

  // Update investment values (Admin only)
  updateInvestmentValues: async (productId, newPrice) => {
    const response = await api.put('/api/investments/update-values', { productId, newPrice });
    return response.data;
  },

  // Get user investment by product
  getUserInvestmentByProduct: async (productId) => {
    const response = await api.get(`/api/investments/product/${productId}/user`);
    return response.data;
  },
};

// Logs API
export const logsAPI = {
  // Get transaction logs
  getTransactionLogs: async (params = {}) => {
    const response = await api.get('/api/logs/transactions', { params });
    return response.data;
  },

  // Get error logs
  getErrorLogs: async (params = {}) => {
    const response = await api.get('/api/logs/errors', { params });
    return response.data;
  },

  // Get error summary
  getErrorSummary: async (params = {}) => {
    const response = await api.get('/api/logs/errors/summary', { params });
    return response.data;
  },

  // Get API stats
  getApiStats: async (params = {}) => {
    const response = await api.get('/api/logs/api-stats', { params });
    return response.data;
  },

  // Get user activity
  getUserActivity: async (params = {}) => {
    const response = await api.get('/api/logs/user-activity', { params });
    return response.data;
  },

  // Get system health
  getSystemHealth: async (params = {}) => {
    const response = await api.get('/api/logs/system-health', { params });
    return response.data;
  },
};

// Health check
export const healthAPI = {
  check: async () => {
    const response = await api.get('/health');
    return response.data;
  },
};

// Utility functions
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    localStorage.removeItem('token');
    delete api.defaults.headers.common['Authorization'];
  }
};

export const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  delete api.defaults.headers.common['Authorization'];
};

export const getStoredUser = () => {
  if (typeof window !== 'undefined') {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  }
  return null;
};

export const setStoredUser = (user) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('user', JSON.stringify(user));
  }
};

export default api;
