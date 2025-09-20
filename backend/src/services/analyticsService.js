/**
 * Analytics Service
 * Provides comprehensive analytics and monitoring capabilities
 */

const { executeQuery } = require('../config/db');
const logger = require('../utils/logger');

class AnalyticsService {
  /**
   * Get user engagement metrics
   */
  static async getUserEngagementMetrics(days = 30) {
    try {
      const query = `
        SELECT 
          DATE(created_at) as date,
          COUNT(DISTINCT user_id) as unique_users,
          COUNT(*) as total_requests,
          AVG(response_time_ms) as avg_response_time,
          COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count
        FROM transaction_logs 
        WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        GROUP BY DATE(created_at)
        ORDER BY date DESC
      `;
      
      const metrics = await executeQuery(query, [days]);
      
      return {
        success: true,
        data: {
          dailyMetrics: metrics,
          summary: {
            totalDays: days,
            avgDailyUsers: metrics.reduce((sum, day) => sum + day.unique_users, 0) / days,
            avgDailyRequests: metrics.reduce((sum, day) => sum + day.total_requests, 0) / days,
            avgResponseTime: metrics.reduce((sum, day) => sum + day.avg_response_time, 0) / days,
            totalErrors: metrics.reduce((sum, day) => sum + day.error_count, 0)
          }
        }
      };
    } catch (error) {
      logger.error('Error getting user engagement metrics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get investment performance analytics
   */
  static async getInvestmentPerformanceAnalytics(days = 30) {
    try {
      const query = `
        SELECT 
          p.category,
          p.risk_level,
          COUNT(i.id) as total_investments,
          SUM(i.amount) as total_invested,
          AVG(i.amount) as avg_investment,
          AVG(p.expected_return) as avg_expected_return,
          COUNT(DISTINCT i.user_id) as unique_investors
        FROM investments i
        JOIN investment_products p ON i.product_id = p.id
        WHERE i.investment_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
        AND i.status = 'active'
        GROUP BY p.category, p.risk_level
        ORDER BY total_invested DESC
      `;
      
      const analytics = await executeQuery(query, [days]);
      
      return {
        success: true,
        data: analytics
      };
    } catch (error) {
      logger.error('Error getting investment performance analytics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user behavior analytics
   */
  static async getUserBehaviorAnalytics(days = 30) {
    try {
      const queries = await Promise.all([
        // Most active users
        executeQuery(`
          SELECT 
            u.email,
            u.first_name,
            u.last_name,
            COUNT(tl.id) as request_count,
            COUNT(DISTINCT DATE(tl.created_at)) as active_days,
            AVG(tl.response_time_ms) as avg_response_time
          FROM users u
          JOIN transaction_logs tl ON u.id = tl.user_id
          WHERE tl.created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY u.id, u.email, u.first_name, u.last_name
          ORDER BY request_count DESC
          LIMIT 10
        `, [days]),
        
        // Most popular endpoints
        executeQuery(`
          SELECT 
            endpoint,
            method,
            COUNT(*) as request_count,
            COUNT(DISTINCT user_id) as unique_users,
            AVG(response_time_ms) as avg_response_time,
            COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY endpoint, method
          ORDER BY request_count DESC
          LIMIT 20
        `, [days]),
        
        // Peak usage hours
        executeQuery(`
          SELECT 
            HOUR(created_at) as hour,
            COUNT(*) as request_count,
            COUNT(DISTINCT user_id) as unique_users
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY HOUR(created_at)
          ORDER BY hour
        `, [days])
      ]);
      
      return {
        success: true,
        data: {
          mostActiveUsers: queries[0],
          popularEndpoints: queries[1],
          peakUsageHours: queries[2]
        }
      };
    } catch (error) {
      logger.error('Error getting user behavior analytics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get system performance metrics
   */
  static async getSystemPerformanceMetrics(days = 7) {
    try {
      const queries = await Promise.all([
        // Response time trends
        executeQuery(`
          SELECT 
            DATE(created_at) as date,
            AVG(response_time_ms) as avg_response_time,
            MIN(response_time_ms) as min_response_time,
            MAX(response_time_ms) as max_response_time,
            COUNT(*) as total_requests
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY DATE(created_at)
          ORDER BY date DESC
        `, [days]),
        
        // Error rate trends
        executeQuery(`
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as total_requests,
            COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count,
            ROUND((COUNT(CASE WHEN status_code >= 400 THEN 1 END) / COUNT(*)) * 100, 2) as error_rate
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY DATE(created_at)
          ORDER BY date DESC
        `, [days]),
        
        // Database performance
        executeQuery(`
          SELECT 
            'database' as metric,
            COUNT(*) as total_queries,
            AVG(response_time_ms) as avg_response_time,
            COUNT(CASE WHEN response_time_ms > 1000 THEN 1 END) as slow_queries
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          AND endpoint LIKE '%/api/%'
        `, [days])
      ]);
      
      return {
        success: true,
        data: {
          responseTimeTrends: queries[0],
          errorRateTrends: queries[1],
          databasePerformance: queries[2][0]
        }
      };
    } catch (error) {
      logger.error('Error getting system performance metrics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get business metrics
   */
  static async getBusinessMetrics(days = 30) {
    try {
      const queries = await Promise.all([
        // Revenue metrics
        executeQuery(`
          SELECT 
            DATE(investment_date) as date,
            COUNT(*) as new_investments,
            SUM(amount) as total_invested,
            AVG(amount) as avg_investment
          FROM investments 
          WHERE investment_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          AND status = 'active'
          GROUP BY DATE(investment_date)
          ORDER BY date DESC
        `, [days]),
        
        // User growth
        executeQuery(`
          SELECT 
            DATE(created_at) as date,
            COUNT(*) as new_users
          FROM users 
          WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          GROUP BY DATE(created_at)
          ORDER BY date DESC
        `, [days]),
        
        // Product performance
        executeQuery(`
          SELECT 
            p.name,
            p.category,
            p.risk_level,
            COUNT(i.id) as investment_count,
            SUM(i.amount) as total_invested,
            AVG(i.amount) as avg_investment
          FROM investment_products p
          LEFT JOIN investments i ON p.id = i.product_id 
          AND i.investment_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
          AND i.status = 'active'
          GROUP BY p.id, p.name, p.category, p.risk_level
          ORDER BY total_invested DESC
        `, [days])
      ]);
      
      return {
        success: true,
        data: {
          revenueMetrics: queries[0],
          userGrowth: queries[1],
          productPerformance: queries[2]
        }
      };
    } catch (error) {
      logger.error('Error getting business metrics:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get real-time dashboard data
   */
  static async getRealTimeDashboardData() {
    try {
      const queries = await Promise.all([
        // Current active users (last 5 minutes)
        executeQuery(`
          SELECT COUNT(DISTINCT user_id) as active_users
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
        `),
        
        // Recent transactions (last hour)
        executeQuery(`
          SELECT COUNT(*) as recent_transactions
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        `),
        
        // System health
        executeQuery(`
          SELECT 
            COUNT(*) as total_requests,
            COUNT(CASE WHEN status_code >= 400 THEN 1 END) as error_count,
            AVG(response_time_ms) as avg_response_time
          FROM transaction_logs 
          WHERE created_at >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
        `),
        
        // Recent investments
        executeQuery(`
          SELECT COUNT(*) as recent_investments
          FROM investments 
          WHERE investment_date >= DATE_SUB(NOW(), INTERVAL 1 HOUR)
          AND status = 'active'
        `)
      ]);
      
      return {
        success: true,
        data: {
          activeUsers: queries[0][0].active_users,
          recentTransactions: queries[1][0].recent_transactions,
          systemHealth: queries[2][0],
          recentInvestments: queries[3][0].recent_investments,
          timestamp: new Date().toISOString()
        }
      };
    } catch (error) {
      logger.error('Error getting real-time dashboard data:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Generate analytics report
   */
  static async generateAnalyticsReport(days = 30) {
    try {
      const [
        engagementMetrics,
        performanceAnalytics,
        behaviorAnalytics,
        systemMetrics,
        businessMetrics
      ] = await Promise.all([
        this.getUserEngagementMetrics(days),
        this.getInvestmentPerformanceAnalytics(days),
        this.getUserBehaviorAnalytics(days),
        this.getSystemPerformanceMetrics(Math.min(days, 7)),
        this.getBusinessMetrics(days)
      ]);
      
      return {
        success: true,
        data: {
          reportPeriod: `${days} days`,
          generatedAt: new Date().toISOString(),
          engagement: engagementMetrics.data,
          performance: performanceAnalytics.data,
          behavior: behaviorAnalytics.data,
          system: systemMetrics.data,
          business: businessMetrics.data
        }
      };
    } catch (error) {
      logger.error('Error generating analytics report:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = AnalyticsService;
