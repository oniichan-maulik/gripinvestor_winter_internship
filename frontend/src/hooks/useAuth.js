/**
 * Authentication Hook
 * Manages user authentication state and operations
 */

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { authAPI, setAuthToken, clearAuth, getStoredUser, setStoredUser } from '../services/api';
import toast from 'react-hot-toast';

export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();

  // Initialize auth state
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        const token = localStorage.getItem('token');
        const storedUser = getStoredUser();

        if (token && storedUser) {
          setAuthToken(token);
          setUser(storedUser);
          setIsAuthenticated(true);
          
          // Verify token is still valid
          try {
            await authAPI.getProfile();
          } catch (error) {
            // Token is invalid, clear auth
            clearAuth();
            setUser(null);
            setIsAuthenticated(false);
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
        clearAuth();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Login function
  const login = useCallback(async (credentials) => {
    try {
      setLoading(true);
      const response = await authAPI.login(credentials);
      
      if (response.success) {
        const { token, user: userData } = response.data;
        
        setAuthToken(token);
        setStoredUser(userData);
        setUser(userData);
        setIsAuthenticated(true);
        
        toast.success('Login successful!');
        return { success: true, user: userData };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.response?.data?.message || 'Login failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Register function
  const register = useCallback(async (userData) => {
    try {
      setLoading(true);
      const response = await authAPI.register(userData);
      
      if (response.success) {
        toast.success('Registration successful! Please check your email for verification.');
        return { success: true };
      }
    } catch (error) {
      console.error('Registration error:', error);
      return { success: false, error: error.response?.data?.message || 'Registration failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Logout function
  const logout = useCallback(() => {
    clearAuth();
    setUser(null);
    setIsAuthenticated(false);
    toast.success('Logged out successfully');
    router.push('/auth/login');
  }, [router]);

  // Update profile function
  const updateProfile = useCallback(async (profileData) => {
    try {
      setLoading(true);
      const response = await authAPI.updateProfile(profileData);
      
      if (response.success) {
        const updatedUser = response.data;
        setStoredUser(updatedUser);
        setUser(updatedUser);
        toast.success('Profile updated successfully!');
        return { success: true, user: updatedUser };
      }
    } catch (error) {
      console.error('Profile update error:', error);
      return { success: false, error: error.response?.data?.message || 'Profile update failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Change password function
  const changePassword = useCallback(async (passwordData) => {
    try {
      setLoading(true);
      const response = await authAPI.changePassword(passwordData);
      
      if (response.success) {
        toast.success('Password changed successfully!');
        return { success: true };
      }
    } catch (error) {
      console.error('Password change error:', error);
      return { success: false, error: error.response?.data?.message || 'Password change failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Request password reset function
  const requestPasswordReset = useCallback(async (email) => {
    try {
      setLoading(true);
      const response = await authAPI.requestPasswordReset(email);
      
      if (response.success) {
        toast.success('Password reset link sent to your email!');
        return { success: true };
      }
    } catch (error) {
      console.error('Password reset request error:', error);
      return { success: false, error: error.response?.data?.message || 'Password reset request failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Reset password function
  const resetPassword = useCallback(async (token, newPassword) => {
    try {
      setLoading(true);
      const response = await authAPI.resetPassword(token, newPassword);
      
      if (response.success) {
        toast.success('Password reset successfully!');
        return { success: true };
      }
    } catch (error) {
      console.error('Password reset error:', error);
      return { success: false, error: error.response?.data?.message || 'Password reset failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Verify email function
  const verifyEmail = useCallback(async (token) => {
    try {
      setLoading(true);
      const response = await authAPI.verifyEmail(token);
      
      if (response.success) {
        toast.success('Email verified successfully!');
        return { success: true };
      }
    } catch (error) {
      console.error('Email verification error:', error);
      return { success: false, error: error.response?.data?.message || 'Email verification failed' };
    } finally {
      setLoading(false);
    }
  }, []);

  // Analyze password strength function
  const analyzePasswordStrength = useCallback(async (password) => {
    try {
      const response = await authAPI.analyzePasswordStrength(password);
      return response.data;
    } catch (error) {
      console.error('Password analysis error:', error);
      return null;
    }
  }, []);

  // Refresh user data
  const refreshUser = useCallback(async () => {
    try {
      const response = await authAPI.getProfile();
      if (response.success) {
        const userData = response.data;
        setStoredUser(userData);
        setUser(userData);
        return userData;
      }
    } catch (error) {
      console.error('Refresh user error:', error);
      return null;
    }
  }, []);

  // Check if user is admin
  const isAdmin = useCallback(() => {
    return user?.isAdmin || false;
  }, [user]);

  // Check if user is verified
  const isVerified = useCallback(() => {
    return user?.isVerified || false;
  }, [user]);

  // Get user's risk appetite
  const getRiskAppetite = useCallback(() => {
    return user?.riskAppetite || 'moderate';
  }, [user]);

  return {
    // State
    user,
    loading,
    isAuthenticated,
    
    // Actions
    login,
    register,
    logout,
    updateProfile,
    changePassword,
    requestPasswordReset,
    resetPassword,
    verifyEmail,
    analyzePasswordStrength,
    refreshUser,
    
    // Utilities
    isAdmin,
    isVerified,
    getRiskAppetite,
  };
};

export default useAuth;
