/**
 * Authentication Middleware
 * Handles JWT token verification and user authentication
 */

const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const UserModel = require('../models/userModel');
const { logger } = require('../config/db');

// Placeholder values are published in this repo, so anyone could sign admin tokens with them
const configuredSecret = process.env.JWT_SECRET;
const hasSecret = Boolean(configuredSecret) && !configuredSecret.startsWith('your-');
if (!hasSecret && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET must be set to a private random value in production');
}
if (!hasSecret) {
  logger.warn('JWT_SECRET is not set; using a random one, so restarting signs everyone out');
}
const JWT_SECRET = hasSecret ? configuredSecret : crypto.randomBytes(32).toString('hex');

/**
 * Verify JWT token and authenticate user
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Access token required'
      });
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get user from database
    const user = await UserModel.getUserById(decoded.userId);
    
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid token - user not found'
      });
    }

    if (!user.is_verified) {
      return res.status(401).json({
        success: false,
        message: 'Account not verified'
      });
    }

    // Add user to request object
    req.user = user;
    next();
  } catch (error) {
    logger.error('Authentication error:', error);
    
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Invalid token'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Token expired'
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Authentication failed'
    });
  }
};

/**
 * Verify admin privileges
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const requireAdmin = (req, res, next) => {
  if (!req.user || !req.user.is_admin) {
    return res.status(403).json({
      success: false,
      message: 'Admin privileges required'
    });
  }
  next();
};

/**
 * Optional authentication - doesn't fail if no token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await UserModel.getUserById(decoded.userId);
      
      if (user && user.is_verified) {
        req.user = user;
      }
    }
    
    next();
  } catch (error) {
    // Continue without authentication if token is invalid
    next();
  }
};

/**
 * Generate JWT token
 * @param {Object} user - User object
 * @returns {string} JWT token
 */
const generateToken = (user) => {
  const payload = {
    userId: user.id,
    email: user.email,
    isAdmin: user.is_admin
  };

  return jwt.sign(
    payload,
    JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h',
      issuer: 'mini-investment-platform',
      audience: 'mini-investment-users'
    }
  );
};

/**
 * Verify email verification token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const verifyEmailToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Verification token required'
      });
    }

    const success = await UserModel.verifyUser(token);
    
    if (!success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired verification token'
      });
    }

    req.verificationSuccess = true;
    next();
  } catch (error) {
    logger.error('Email verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Email verification failed'
    });
  }
};

/**
 * Verify password reset token
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const verifyResetToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    
    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Reset token required'
      });
    }

    // Check if token exists and is not expired
    const query = `
      SELECT id, email FROM users 
      WHERE reset_token = ? AND reset_token_expires > NOW()
    `;
    
    const { executeQuery } = require('../config/db');
    const users = await executeQuery(query, [token]);
    
    if (users.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid or expired reset token'
      });
    }

    req.resetUser = users[0];
    next();
  } catch (error) {
    logger.error('Reset token verification error:', error);
    return res.status(500).json({
      success: false,
      message: 'Reset token verification failed'
    });
  }
};

const authLimitOptions = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: parseInt(process.env.RATE_LIMIT_AUTH_MAX_REQUESTS, 10) || 5,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.'
  }
};

// Registration and password reset requests: every attempt counts
const authRateLimit = rateLimit(authLimitOptions);

// Login: only failed attempts count
const loginRateLimit = rateLimit({ ...authLimitOptions, skipSuccessfulRequests: true });

module.exports = {
  authenticateToken,
  requireAdmin,
  optionalAuth,
  generateToken,
  verifyEmailToken,
  verifyResetToken,
  authRateLimit,
  loginRateLimit
};
