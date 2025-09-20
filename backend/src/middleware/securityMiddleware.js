/**
 * Security Middleware
 * Additional security measures beyond basic authentication
 */

const rateLimit = require('express-rate-limit');
const slowDown = require('express-slow-down');
const helmet = require('helmet');
const logger = require('../utils/logger');

/**
 * Rate limiting for different types of requests
 */
const createRateLimit = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      success: false,
      message: message || 'Too many requests, please try again later.'
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      logger.warn('Rate limit exceeded', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        endpoint: req.originalUrl,
        method: req.method
      });
      res.status(429).json({
        success: false,
        message: message || 'Too many requests, please try again later.'
      });
    }
  });
};

// General API rate limiting
const generalLimiter = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  100, // 100 requests per window
  'Too many API requests, please try again later.'
);

// Authentication rate limiting (stricter)
const authLimiter = createRateLimit(
  15 * 60 * 1000, // 15 minutes
  5, // 5 requests per window
  'Too many authentication attempts, please try again later.'
);

// Investment operations rate limiting
const investmentLimiter = createRateLimit(
  60 * 1000, // 1 minute
  10, // 10 requests per minute
  'Too many investment operations, please slow down.'
);

// Admin operations rate limiting
const adminLimiter = createRateLimit(
  60 * 1000, // 1 minute
  20, // 20 requests per minute
  'Too many admin operations, please slow down.'
);

/**
 * Speed limiting - slows down requests after certain threshold
 */
const speedLimiter = slowDown({
  windowMs: 15 * 60 * 1000, // 15 minutes
  delayAfter: 50, // Allow 50 requests per window without delay
  delayMs: 500, // Add 500ms delay per request after delayAfter
  maxDelayMs: 20000, // Maximum delay of 20 seconds
  onLimitReached: (req, res, options) => {
    logger.warn('Speed limit reached', {
      ip: req.ip,
      endpoint: req.originalUrl,
      method: req.method
    });
  }
});

/**
 * Enhanced security headers
 */
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:"],
      scriptSrc: ["'self'"],
      connectSrc: ["'self'"],
      frameSrc: ["'none'"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  hsts: {
    maxAge: 31536000,
    includeSubDomains: true,
    preload: true
  }
});

/**
 * IP whitelist middleware (for admin operations)
 */
const ipWhitelist = (allowedIPs = []) => {
  return (req, res, next) => {
    const clientIP = req.ip || req.connection.remoteAddress;
    
    if (allowedIPs.length > 0 && !allowedIPs.includes(clientIP)) {
      logger.warn('IP not in whitelist', {
        ip: clientIP,
        endpoint: req.originalUrl,
        method: req.method
      });
      return res.status(403).json({
        success: false,
        message: 'Access denied from this IP address.'
      });
    }
    
    next();
  };
};

/**
 * Request size limiting
 */
const requestSizeLimiter = (maxSize = '10mb') => {
  return (req, res, next) => {
    const contentLength = parseInt(req.get('content-length') || '0');
    const maxBytes = parseSize(maxSize);
    
    if (contentLength > maxBytes) {
      logger.warn('Request too large', {
        ip: req.ip,
        contentLength,
        maxBytes,
        endpoint: req.originalUrl
      });
      return res.status(413).json({
        success: false,
        message: 'Request entity too large.'
      });
    }
    
    next();
  };
};

/**
 * Parse size string to bytes
 */
function parseSize(size) {
  const units = {
    'b': 1,
    'kb': 1024,
    'mb': 1024 * 1024,
    'gb': 1024 * 1024 * 1024
  };
  
  const match = size.toLowerCase().match(/^(\d+(?:\.\d+)?)\s*(b|kb|mb|gb)$/);
  if (!match) return 10 * 1024 * 1024; // Default 10MB
  
  const value = parseFloat(match[1]);
  const unit = match[2];
  
  return Math.floor(value * units[unit]);
}

/**
 * Suspicious activity detection
 */
const suspiciousActivityDetector = (req, res, next) => {
  const suspiciousPatterns = [
    /\.\./, // Directory traversal
    /<script/i, // XSS attempts
    /union.*select/i, // SQL injection
    /javascript:/i, // JavaScript injection
    /on\w+\s*=/i, // Event handler injection
  ];
  
  const checkString = JSON.stringify({
    url: req.originalUrl,
    body: req.body,
    query: req.query,
    params: req.params
  });
  
  for (const pattern of suspiciousPatterns) {
    if (pattern.test(checkString)) {
      logger.error('Suspicious activity detected', {
        ip: req.ip,
        userAgent: req.get('User-Agent'),
        endpoint: req.originalUrl,
        method: req.method,
        pattern: pattern.toString()
      });
      
      return res.status(400).json({
        success: false,
        message: 'Invalid request detected.'
      });
    }
  }
  
  next();
};

/**
 * API key validation middleware (for external integrations)
 */
const apiKeyValidator = (req, res, next) => {
  const apiKey = req.get('X-API-Key');
  
  if (!apiKey) {
    return next(); // No API key required for this endpoint
  }
  
  const validApiKeys = process.env.VALID_API_KEYS?.split(',') || [];
  
  if (!validApiKeys.includes(apiKey)) {
    logger.warn('Invalid API key', {
      ip: req.ip,
      endpoint: req.originalUrl,
      method: req.method
    });
    
    return res.status(401).json({
      success: false,
      message: 'Invalid API key.'
    });
  }
  
  next();
};

/**
 * Request timeout middleware
 */
const requestTimeout = (timeout = 30000) => {
  return (req, res, next) => {
    req.setTimeout(timeout, () => {
      logger.warn('Request timeout', {
        ip: req.ip,
        endpoint: req.originalUrl,
        method: req.method,
        timeout
      });
      
      if (!res.headersSent) {
        res.status(408).json({
          success: false,
          message: 'Request timeout.'
        });
      }
    });
    
    next();
  };
};

module.exports = {
  generalLimiter,
  authLimiter,
  investmentLimiter,
  adminLimiter,
  speedLimiter,
  securityHeaders,
  ipWhitelist,
  requestSizeLimiter,
  suspiciousActivityDetector,
  apiKeyValidator,
  requestTimeout
};
