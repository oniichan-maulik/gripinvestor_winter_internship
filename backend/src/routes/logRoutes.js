/**
 * Log Routes
 * Handles all transaction log-related endpoints
 */

const express = require('express');
const { query, validationResult } = require('express-validator');
const LogController = require('../controllers/logController');
const { authenticateToken } = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Validation rules
const logQueryValidation = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('userId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('User ID must be a positive integer'),
  query('method')
    .optional()
    .isIn(['GET', 'POST', 'PUT', 'DELETE', 'PATCH'])
    .withMessage('Method must be a valid HTTP method'),
  query('statusCode')
    .optional()
    .isInt({ min: 100, max: 599 })
    .withMessage('Status code must be between 100 and 599'),
  query('startDate')
    .optional()
    .isISO8601()
    .withMessage('Start date must be a valid ISO 8601 date'),
  query('endDate')
    .optional()
    .isISO8601()
    .withMessage('End date must be a valid ISO 8601 date'),
  query('days')
    .optional()
    .isInt({ min: 1, max: 365 })
    .withMessage('Days must be between 1 and 365'),
  query('hours')
    .optional()
    .isInt({ min: 1, max: 168 })
    .withMessage('Hours must be between 1 and 168'),
  query('sortBy')
    .optional()
    .isIn(['created_at', 'method', 'endpoint', 'status_code', 'response_time_ms'])
    .withMessage('Invalid sort field'),
  query('sortOrder')
    .optional()
    .isIn(['ASC', 'DESC'])
    .withMessage('Sort order must be ASC or DESC'),
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array()
    });
  }
];

// Transaction logs routes
router.get('/transactions', logQueryValidation, LogController.getTransactionLogs);
router.get('/errors', logQueryValidation, LogController.getErrorLogs);
router.get('/errors/summary', logQueryValidation, LogController.getErrorSummary);
router.get('/api-stats', logQueryValidation, LogController.getApiStats);
router.get('/user-activity', logQueryValidation, LogController.getUserActivity);
router.get('/system-health', logQueryValidation, LogController.getSystemHealth);

module.exports = router;
