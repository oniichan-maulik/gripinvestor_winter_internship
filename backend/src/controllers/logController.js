/**
 * Log Controller
 * Handles transaction logs and AI-powered error analysis
 */

const { executeQuery } = require('../config/db');
const AIService = require('../services/aiService');
const { logger } = require('../config/db');

class LogController {
  /**
   * Get transaction logs with filtering
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getTransactionLogs(req, res) {
    try {
      const {
        page = 1,
        limit = 50,
        userId,
        email,
        method,
        statusCode,
        startDate,
        endDate,
        sortBy = 'created_at',
        sortOrder = 'DESC'
      } = req.query;

      const offset = (page - 1) * limit;
      let whereConditions = [];
      let params = [];

      // Add filters
      if (userId) {
        whereConditions.push('user_id = ?');
        params.push(userId);
      }

      if (email) {
        whereConditions.push('email LIKE ?');
        params.push(`%${email}%`);
      }

      if (method) {
        whereConditions.push('method = ?');
        params.push(method.toUpperCase());
      }

      if (statusCode) {
        whereConditions.push('status_code = ?');
        params.push(parseInt(statusCode));
      }

      if (startDate) {
        whereConditions.push('created_at >= ?');
        params.push(new Date(startDate));
      }

      if (endDate) {
        whereConditions.push('created_at <= ?');
        params.push(new Date(endDate));
      }

      // Admin can see all logs, users can only see their own
      if (!req.user.is_admin) {
        whereConditions.push('user_id = ?');
        params.push(req.user.id);
      }

      const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM transaction_logs
        ${whereClause}
      `;
      
      const countResult = await executeQuery(countQuery, params);
      const total = countResult[0].total;

      // Get logs
      const query = `
        SELECT 
          id, user_id, email, method, endpoint, status_code, 
          request_body, response_body, response_time_ms, ip_address, 
          user_agent, error_message, created_at
        FROM transaction_logs
        ${whereClause}
        ORDER BY ${sortBy} ${sortOrder}
        LIMIT ? OFFSET ?
      `;

      params.push(Number(limit), offset);
      const logs = await executeQuery(query, params);

      res.json({
        success: true,
        data: {
          logs,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      logger.error('Get transaction logs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch transaction logs'
      });
    }
  }

  /**
   * Get error logs with AI analysis
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getErrorLogs(req, res) {
    try {
      const {
        page = 1,
        limit = 50,
        startDate,
        endDate,
        statusCode
      } = req.query;

      const offset = (page - 1) * limit;
      let whereConditions = ['error_message IS NOT NULL'];
      let params = [];

      // Add filters
      if (startDate) {
        whereConditions.push('created_at >= ?');
        params.push(new Date(startDate));
      }

      if (endDate) {
        whereConditions.push('created_at <= ?');
        params.push(new Date(endDate));
      }

      if (statusCode) {
        whereConditions.push('status_code = ?');
        params.push(parseInt(statusCode));
      }

      // Admin can see all error logs, users can only see their own
      if (!req.user.is_admin) {
        whereConditions.push('user_id = ?');
        params.push(req.user.id);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM transaction_logs
        ${whereClause}
      `;
      
      const countResult = await executeQuery(countQuery, params);
      const total = countResult[0].total;

      // Get error logs
      const query = `
        SELECT 
          id, user_id, email, method, endpoint, status_code, 
          error_message, response_time_ms, ip_address, created_at
        FROM transaction_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;

      params.push(Number(limit), offset);
      const errorLogs = await executeQuery(query, params);

      res.json({
        success: true,
        data: {
          errorLogs,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      logger.error('Get error logs error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch error logs'
      });
    }
  }

  /**
   * Get AI-powered error summary
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getErrorSummary(req, res) {
    try {
      const {
        days = 7,
        statusCode
      } = req.query;

      let whereConditions = ['error_message IS NOT NULL'];
      let params = [];

      // Add date filter
      whereConditions.push('created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)');
      params.push(parseInt(days));

      if (statusCode) {
        whereConditions.push('status_code = ?');
        params.push(parseInt(statusCode));
      }

      // Admin can see all error logs, users can only see their own
      if (!req.user.is_admin) {
        whereConditions.push('user_id = ?');
        params.push(req.user.id);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      // Get error logs for analysis
      const query = `
        SELECT 
          status_code, error_message, method, endpoint, 
          response_time_ms, created_at
        FROM transaction_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT 100
      `;

      const errorLogs = await executeQuery(query, params);

      if (errorLogs.length === 0) {
        return res.json({
          success: true,
          data: {
            summary: {
              commonErrors: [],
              frequency: {},
              rootCauses: [],
              fixes: [],
              prevention: []
            },
            totalErrors: 0,
            period: `${days} days`
          }
        });
      }

      // Generate AI error summary
      const summary = await AIService.generateErrorSummary(errorLogs);

      // Get error frequency statistics
      const frequencyQuery = `
        SELECT 
          status_code,
          COUNT(*) as count,
          COUNT(DISTINCT endpoint) as unique_endpoints,
          AVG(response_time_ms) as avg_response_time
        FROM transaction_logs
        ${whereClause}
        GROUP BY status_code
        ORDER BY count DESC
      `;

      const frequencyStats = await executeQuery(frequencyQuery, params);

      res.json({
        success: true,
        data: {
          summary,
          frequencyStats,
          totalErrors: errorLogs.length,
          period: `${days} days`
        }
      });
    } catch (error) {
      logger.error('Get error summary error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate error summary'
      });
    }
  }

  /**
   * Get API usage statistics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getApiStats(req, res) {
    try {
      const { days = 7 } = req.query;

      let whereConditions = ['created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)'];
      let params = [parseInt(days)];

      // Admin can see all stats, users can only see their own
      if (!req.user.is_admin) {
        whereConditions.push('user_id = ?');
        params.push(req.user.id);
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      // Get endpoint usage statistics
      const endpointStatsQuery = `
        SELECT 
          CONCAT(method, ' ', endpoint) as endpoint,
          COUNT(*) as request_count,
          AVG(response_time_ms) as avg_response_time,
          COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count,
          COUNT(DISTINCT user_id) as unique_users
        FROM transaction_logs
        ${whereClause}
        GROUP BY method, endpoint
        ORDER BY request_count DESC
        LIMIT 20
      `;

      const endpointStats = await executeQuery(endpointStatsQuery, params);

      // Get method statistics
      const methodStatsQuery = `
        SELECT 
          method,
          COUNT(*) as request_count,
          AVG(response_time_ms) as avg_response_time,
          COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count
        FROM transaction_logs
        ${whereClause}
        GROUP BY method
        ORDER BY request_count DESC
      `;

      const methodStats = await executeQuery(methodStatsQuery, params);

      // Get status code statistics
      const statusStatsQuery = `
        SELECT 
          status_code,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / (SELECT COUNT(*) FROM transaction_logs ${whereClause}), 2) as percentage
        FROM transaction_logs
        ${whereClause}
        GROUP BY status_code
        ORDER BY count DESC
      `;

      const statusStats = await executeQuery(statusStatsQuery, [...params, ...params]);

      // Get daily usage
      const dailyUsageQuery = `
        SELECT 
          DATE(created_at) as date,
          COUNT(*) as request_count,
          COUNT(DISTINCT user_id) as unique_users,
          AVG(response_time_ms) as avg_response_time
        FROM transaction_logs
        ${whereClause}
        GROUP BY DATE(created_at)
        ORDER BY date DESC
        LIMIT 30
      `;

      const dailyUsage = await executeQuery(dailyUsageQuery, params);

      res.json({
        success: true,
        data: {
          endpointStats,
          methodStats,
          statusStats,
          dailyUsage,
          period: `${days} days`
        }
      });
    } catch (error) {
      logger.error('Get API stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch API statistics'
      });
    }
  }

  /**
   * Get user activity logs
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getUserActivity(req, res) {
    try {
      const {
        page = 1,
        limit = 50,
        startDate,
        endDate
      } = req.query;

      const offset = (page - 1) * limit;
      let whereConditions = ['user_id = ?'];
      let params = [req.user.id];

      // Add date filters
      if (startDate) {
        whereConditions.push('created_at >= ?');
        params.push(new Date(startDate));
      }

      if (endDate) {
        whereConditions.push('created_at <= ?');
        params.push(new Date(endDate));
      }

      const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM transaction_logs
        ${whereClause}
      `;
      
      const countResult = await executeQuery(countQuery, params);
      const total = countResult[0].total;

      // Get user activity
      const query = `
        SELECT 
          id, user_id, method, endpoint, status_code, response_time_ms, 
          created_at, error_message
        FROM transaction_logs
        ${whereClause}
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;

      params.push(Number(limit), offset);
      const activity = await executeQuery(query, params);

      res.json({
        success: true,
        data: {
          activity,
          pagination: {
            page: parseInt(page),
            limit: parseInt(limit),
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1
          }
        }
      });
    } catch (error) {
      logger.error('Get user activity error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch user activity'
      });
    }
  }

  /**
   * Get system health metrics
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getSystemHealth(req, res) {
    try {
      const { hours = 24 } = req.query;

      // Get recent error rate
      const errorRateQuery = `
        SELECT 
          COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count,
          COUNT(*) as total_requests,
          ROUND(COUNT(CASE WHEN status_code >= 400 THEN 1 END) * 100.0 / COUNT(*), 2) as error_rate
        FROM transaction_logs
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
      `;

      const errorRate = await executeQuery(errorRateQuery, [parseInt(hours)]);

      // Get average response time
      const responseTimeQuery = `
        SELECT 
          AVG(response_time_ms) as avg_response_time,
          MAX(response_time_ms) as max_response_time,
          MIN(response_time_ms) as min_response_time
        FROM transaction_logs
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
      `;

      const responseTime = await executeQuery(responseTimeQuery, [parseInt(hours)]);

      // Get top error endpoints
      const topErrorsQuery = `
        SELECT 
          CONCAT(method, ' ', endpoint) as endpoint,
          COUNT(*) as error_count,
          status_code
        FROM transaction_logs
        WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? HOUR)
          AND status_code >= 400
        GROUP BY method, endpoint, status_code
        ORDER BY error_count DESC
        LIMIT 10
      `;

      const topErrors = await executeQuery(topErrorsQuery, [parseInt(hours)]);

      res.json({
        success: true,
        data: {
          errorRate: errorRate[0],
          responseTime: responseTime[0],
          topErrors,
          period: `${hours} hours`
        }
      });
    } catch (error) {
      logger.error('Get system health error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch system health metrics'
      });
    }
  }
}

module.exports = LogController;
