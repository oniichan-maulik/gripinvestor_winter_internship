/**
 * Logger Middleware
 * Handles request logging and transaction tracking
 */

const { logger } = require('../config/db');
const { executeQuery } = require('../config/db');

const SENSITIVE_KEYS = ['password', 'confirmPassword', 'currentPassword', 'newPassword', 'token'];

// Serialize a body for logging without credentials
const redact = (body) => JSON.stringify(body, (key, value) => (
  SENSITIVE_KEYS.includes(key) ? '[REDACTED]' : value
));

const redactResponse = (body) => {
  try {
    return redact(JSON.parse(body));
  } catch (error) {
    return String(body);
  }
};

// Verification and reset links carry their token in the path
const redactUrl = (url) => url.replace(/(verify-email|reset-password)\/[^/?]+/, '$1/[REDACTED]');

/**
 * Log all API requests and responses
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const requestLogger = async (req, res, next) => {
  const startTime = Date.now();
  const originalSend = res.send;
  
  // Capture response data
  let responseBody = '';
  res.send = function(data) {
    responseBody = data;
    return originalSend.call(this, data);
  };

  // Log when response is finished
  res.on('finish', async () => {
    const endTime = Date.now();
    const responseTime = endTime - startTime;
    
    try {
      const loggedResponse = redactResponse(responseBody);

      // Extract user information
      let userId = null;
      let email = null;
      
      if (req.user) {
        userId = req.user.id;
        email = req.user.email;
      }

      // Prepare log data
      const logData = {
        user_id: userId,
        email: email,
        method: req.method,
        endpoint: redactUrl(req.originalUrl),
        status_code: res.statusCode,
        request_body: req.method !== 'GET' ? redact(req.body) : null,
        response_body: loggedResponse.length > 1000 ? 'Response too large' : loggedResponse,
        response_time_ms: responseTime,
        ip_address: req.ip || req.connection.remoteAddress,
        user_agent: req.get('User-Agent'),
        error_message: res.statusCode >= 400 ? loggedResponse : null
      };

      // Insert into database
      const query = `
        INSERT INTO transaction_logs (
          user_id, email, method, endpoint, status_code, request_body, 
          response_body, response_time_ms, ip_address, user_agent, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await executeQuery(query, [
        logData.user_id,
        logData.email,
        logData.method,
        logData.endpoint,
        logData.status_code,
        logData.request_body,
        logData.response_body,
        logData.response_time_ms,
        logData.ip_address,
        logData.user_agent,
        logData.error_message
      ]);

      // Log to file
      logger.info('API Request', {
        method: req.method,
        url: redactUrl(req.originalUrl),
        status: res.statusCode,
        responseTime: `${responseTime}ms`,
        user: email || 'anonymous',
        ip: req.ip
      });

    } catch (error) {
      logger.error('Failed to log request:', error);
    }
  });

  next();
};

/**
 * Error logging middleware
 * @param {Error} err - Error object
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const errorLogger = (err, req, res, next) => {
  logger.error('Unhandled Error', {
    error: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
    user: req.user ? req.user.email : 'anonymous',
    ip: req.ip
  });

  // Log to database
  const logError = async () => {
    try {
      const query = `
        INSERT INTO transaction_logs (
          user_id, email, method, endpoint, status_code, 
          response_time_ms, ip_address, user_agent, error_message
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      await executeQuery(query, [
        req.user ? req.user.id : null,
        req.user ? req.user.email : null,
        req.method,
        req.originalUrl,
        500,
        0,
        req.ip || req.connection.remoteAddress,
        req.get('User-Agent'),
        err.message
      ]);
    } catch (dbError) {
      logger.error('Failed to log error to database:', dbError);
    }
  };

  logError();

  next(err);
};

/**
 * Security logging middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const securityLogger = (req, res, next) => {
  // Log suspicious activities
  const suspiciousPatterns = [
    /script/i,
    /<script/i,
    /javascript:/i,
    /onload=/i,
    /onerror=/i,
    /union.*select/i,
    /drop.*table/i,
    /delete.*from/i,
    /insert.*into/i,
    /update.*set/i
  ];

  const checkSuspicious = (data) => {
    if (typeof data === 'string') {
      return suspiciousPatterns.some(pattern => pattern.test(data));
    }
    if (typeof data === 'object' && data !== null) {
      return Object.values(data).some(checkSuspicious);
    }
    return false;
  };

  if (checkSuspicious(req.body) || checkSuspicious(req.query) || checkSuspicious(req.params)) {
    logger.warn('Suspicious activity detected', {
      ip: req.ip,
      userAgent: req.get('User-Agent'),
      url: req.originalUrl,
      method: req.method,
      body: redact(req.body),
      query: req.query,
      params: req.params
    });
  }

  next();
};

/**
 * Performance monitoring middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const performanceMonitor = (req, res, next) => {
  const startTime = process.hrtime();
  
  res.on('finish', () => {
    const [seconds, nanoseconds] = process.hrtime(startTime);
    const responseTime = seconds * 1000 + nanoseconds / 1000000;
    
    // Log slow requests (> 1 second)
    if (responseTime > 1000) {
      logger.warn('Slow request detected', {
        url: req.originalUrl,
        method: req.method,
        responseTime: `${responseTime.toFixed(2)}ms`,
        user: req.user ? req.user.email : 'anonymous'
      });
    }
  });

  next();
};

/**
 * API usage analytics middleware
 * @param {Object} req - Express request object
 * @param {Object} res - Express response object
 * @param {Function} next - Next middleware function
 */
const analyticsLogger = (req, res, next) => {
  // Track API usage patterns
  const endpoint = req.originalUrl.split('?')[0]; // Remove query parameters
  
  // Simple in-memory analytics (in production, use a proper analytics service)
  if (!global.apiAnalytics) {
    global.apiAnalytics = new Map();
  }
  
  const key = `${req.method}:${endpoint}`;
  const stats = global.apiAnalytics.get(key) || { count: 0, lastUsed: new Date() };
  
  stats.count++;
  stats.lastUsed = new Date();
  global.apiAnalytics.set(key, stats);
  
  // Log popular endpoints
  if (stats.count % 100 === 0) {
    logger.info('API Usage Statistics', {
      endpoint: key,
      totalRequests: stats.count,
      lastUsed: stats.lastUsed
    });
  }

  next();
};

module.exports = {
  requestLogger,
  errorLogger,
  securityLogger,
  performanceMonitor,
  analyticsLogger
};
