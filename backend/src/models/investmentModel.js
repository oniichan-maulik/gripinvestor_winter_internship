/**
 * Investment Model
 * Handles all investment-related database operations
 */

const { executeQuery, executeTransaction } = require('../config/db');

// ORDER BY cannot be parameterized, so only these columns may reach it
const SORTABLE_FIELDS = ['investment_date', 'amount', 'units', 'purchase_price', 'current_value', 'status', 'created_at'];

class InvestmentModel {
  /**
   * Create a new investment
   * @param {Object} investmentData - Investment data
   * @returns {Promise<Object>} Created investment
   */
  static async createInvestment(investmentData) {
    const {
      userId,
      productId,
      amount,
      purchasePrice
    } = investmentData;

    // Calculate units
    const units = amount / purchasePrice;

    // Calculate current value (initially same as amount)
    const currentValue = amount;

    const query = `
      INSERT INTO investments (
        user_id, product_id, amount, units, purchase_price, current_value, status
      ) VALUES (?, ?, ?, ?, ?, ?, 'active')
    `;

    const params = [userId, productId, amount, units, purchasePrice, currentValue];
    const result = await executeQuery(query, params);
    
    return this.getInvestmentById(result.insertId);
  }

  /**
   * Get investment by ID
   * @param {number} investmentId - Investment ID
   * @returns {Promise<Object|null>} Investment object or null
   */
  static async getInvestmentById(investmentId) {
    const query = `
      SELECT 
        i.*,
        p.name as product_name,
        p.category as product_category,
        p.risk_level as product_risk_level,
        p.expected_return as product_expected_return,
        p.current_price as current_product_price,
        (i.current_value - i.amount) as gain_loss,
        ((i.current_value - i.amount) / i.amount * 100) as gain_loss_percentage,
        u.first_name as user_first_name,
        u.last_name as user_last_name
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      JOIN users u ON i.user_id = u.id
      WHERE i.id = ?
    `;
    
    const investments = await executeQuery(query, [investmentId]);
    return investments.length > 0 ? investments[0] : null;
  }

  /**
   * Get user's investments
   * @param {number} userId - User ID
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Investments with pagination
   */
  static async getUserInvestments(userId, options = {}) {
    const {
      page = 1,
      limit = 20,
      status = 'active',
      productId,
      sortBy = 'investment_date',
      sortOrder = 'DESC'
    } = options;

    const orderBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'investment_date';
    const direction = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const offset = (page - 1) * limit;
    let whereConditions = ['i.user_id = ?'];
    let params = [userId];

    if (status) {
      whereConditions.push('i.status = ?');
      params.push(status);
    }

    if (productId) {
      whereConditions.push('i.product_id = ?');
      params.push(productId);
    }

    const whereClause = `WHERE ${whereConditions.join(' AND ')}`;

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM investments i
      ${whereClause}
    `;
    
    const countResult = await executeQuery(countQuery, params);
    const total = countResult[0].total;

    // Get investments
    const query = `
      SELECT 
        i.*,
        p.name as product_name,
        p.category as product_category,
        p.risk_level as product_risk_level,
        p.expected_return as product_expected_return,
        p.current_price as current_product_price,
        (i.current_value - i.amount) as gain_loss,
        ((i.current_value - i.amount) / i.amount * 100) as gain_loss_percentage
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      ${whereClause}
      ORDER BY i.${orderBy} ${direction}, i.id DESC
      LIMIT ? OFFSET ?
    `;

    params.push(limit, offset);
    const investments = await executeQuery(query, params);

    return {
      investments,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1
      }
    };
  }

  /**
   * Get user's portfolio summary
   * @param {number} userId - User ID
   * @returns {Promise<Object>} Portfolio summary
   */
  static async getPortfolioSummary(userId) {
    const query = `
      SELECT 
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(SUM(i.current_value), 0) as current_value,
        COALESCE(SUM(i.current_value - i.amount), 0) as total_gain_loss,
        COALESCE(AVG((i.current_value - i.amount) / i.amount * 100), 0) as avg_return_percentage,
        COALESCE(MIN(i.investment_date), NOW()) as first_investment_date,
        COALESCE(MAX(i.investment_date), NOW()) as last_investment_date
      FROM investments i
      WHERE i.user_id = ? AND i.status = 'active'
    `;
    
    const result = await executeQuery(query, [userId]);
    const summary = result[0] || {
      total_investments: 0,
      total_invested: 0,
      current_value: 0,
      total_gain_loss: 0,
      avg_return_percentage: 0,
      first_investment_date: null,
      last_investment_date: null
    };

    // Calculate overall return percentage
    if (summary.total_invested > 0) {
      summary.overall_return_percentage = (summary.total_gain_loss / summary.total_invested) * 100;
    } else {
      summary.overall_return_percentage = 0;
    }

    return summary;
  }

  /**
   * Get portfolio by category
   * @param {number} userId - User ID
   * @returns {Promise<Array>} Portfolio breakdown by category
   */
  static async getPortfolioByCategory(userId) {
    const query = `
      SELECT 
        p.category,
        COUNT(i.id) as investment_count,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(SUM(i.current_value), 0) as current_value,
        COALESCE(SUM(i.current_value - i.amount), 0) as gain_loss,
        COALESCE(AVG(p.expected_return), 0) as avg_expected_return
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      WHERE i.user_id = ? AND i.status = 'active'
      GROUP BY p.category
      ORDER BY total_invested DESC
    `;
    
    return executeQuery(query, [userId]);
  }

  /**
   * Get portfolio by risk level
   * @param {number} userId - User ID
   * @returns {Promise<Array>} Portfolio breakdown by risk level
   */
  static async getPortfolioByRiskLevel(userId) {
    const query = `
      SELECT 
        p.risk_level,
        COUNT(i.id) as investment_count,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(SUM(i.current_value), 0) as current_value,
        COALESCE(SUM(i.current_value - i.amount), 0) as gain_loss,
        COALESCE(AVG(p.expected_return), 0) as avg_expected_return
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      WHERE i.user_id = ? AND i.status = 'active'
      GROUP BY p.risk_level
      ORDER BY 
        CASE p.risk_level 
          WHEN 'low' THEN 1 
          WHEN 'medium' THEN 2 
          WHEN 'high' THEN 3 
        END
    `;
    
    return executeQuery(query, [userId]);
  }

  /**
   * Get portfolio performance over time
   * @param {number} userId - User ID
   * @param {number} days - Number of days to look back
   * @returns {Promise<Array>} Performance data
   */
  static async getPortfolioPerformance(userId, days = 30) {
    const query = `
      SELECT 
        DATE(i.investment_date) as date,
        COUNT(i.id) as daily_investments,
        COALESCE(SUM(i.amount), 0) as daily_invested,
        COALESCE(SUM(i.current_value), 0) as daily_current_value
      FROM investments i
      WHERE i.user_id = ? 
        AND i.investment_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        AND i.status = 'active'
      GROUP BY DATE(i.investment_date)
      ORDER BY date ASC
    `;
    
    return executeQuery(query, [userId, days]);
  }

  /**
   * Update investment current value
   * @param {number} investmentId - Investment ID
   * @param {number} currentValue - New current value
   * @returns {Promise<boolean>} Update success
   */
  static async updateCurrentValue(investmentId, currentValue) {
    const query = 'UPDATE investments SET current_value = ? WHERE id = ?';
    const result = await executeQuery(query, [currentValue, investmentId]);
    return result.affectedRows > 0;
  }

  /**
   * Revalue all active investments in a product at a new unit price
   * @param {number} productId - Product ID
   * @param {number} price - New price per unit
   * @returns {Promise<number>} Number of investments revalued
   */
  static async revalueByProduct(productId, price) {
    const query = "UPDATE investments SET current_value = units * ? WHERE product_id = ? AND status = 'active'";
    const result = await executeQuery(query, [Number(price), productId]);
    return result.affectedRows;
  }

  /**
   * Sell investment at the product's current price
   * @param {number} investmentId - Investment ID
   * @returns {Promise<Object>} Updated investment
   */
  static async sellInvestment(investmentId) {
    return executeTransaction(async (connection) => {
      // Get investment details
      const [investments] = await connection.execute(
        `SELECT i.*, p.current_price FROM investments i
         JOIN investment_products p ON p.id = i.product_id
         WHERE i.id = ? AND i.status = "active" FOR UPDATE`,
        [investmentId]
      );

      if (investments.length === 0) {
        throw new Error('Investment not found or already sold');
      }

      const { current_price: price, ...investment } = investments[0];
      const sellValue = investment.units * price;

      // Update investment status
      await connection.execute(
        'UPDATE investments SET status = "sold", sold_date = NOW(), current_value = ? WHERE id = ?',
        [sellValue, investmentId]
      );

      // Create portfolio snapshot
      await connection.execute(
        `INSERT INTO portfolio_snapshots (user_id, total_invested, current_value, total_return, return_percentage, snapshot_date)
         SELECT 
           user_id,
           SUM(amount) as total_invested,
           SUM(current_value) as current_value,
           SUM(current_value - amount) as total_return,
           (SUM(current_value - amount) / SUM(amount)) * 100 as return_percentage,
           CURDATE() as snapshot_date
         FROM investments 
         WHERE user_id = ? AND status = 'active'
         GROUP BY user_id`,
        [investment.user_id]
      );

      return {
        ...investment,
        sellValue,
        gainLoss: sellValue - investment.amount,
        gainLossPercentage: ((sellValue - investment.amount) / investment.amount) * 100
      };
    });
  }

  /**
   * Get investment statistics for a product
   * @param {number} productId - Product ID
   * @returns {Promise<Object>} Investment statistics
   */
  static async getProductInvestmentStats(productId) {
    const query = `
      SELECT 
        COUNT(i.id) as total_investments,
        COUNT(DISTINCT i.user_id) as unique_investors,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(AVG(i.amount), 0) as average_investment,
        COALESCE(MIN(i.amount), 0) as min_investment,
        COALESCE(MAX(i.amount), 0) as max_investment,
        COALESCE(SUM(i.current_value), 0) as current_total_value,
        COALESCE(AVG((i.current_value - i.amount) / i.amount * 100), 0) as avg_return_percentage
      FROM investments i
      WHERE i.product_id = ? AND i.status = 'active'
    `;
    
    const result = await executeQuery(query, [productId]);
    return result[0] || {
      total_investments: 0,
      unique_investors: 0,
      total_invested: 0,
      average_investment: 0,
      min_investment: 0,
      max_investment: 0,
      current_total_value: 0,
      avg_return_percentage: 0
    };
  }

  /**
   * Get top investors for a product
   * @param {number} productId - Product ID
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Top investors
   */
  static async getTopInvestors(productId, limit = 10) {
    const query = `
      SELECT 
        u.id as user_id,
        u.first_name,
        u.last_name,
        u.email,
        COUNT(i.id) as investment_count,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(SUM(i.current_value), 0) as current_value,
        COALESCE(SUM(i.current_value - i.amount), 0) as gain_loss
      FROM investments i
      JOIN users u ON i.user_id = u.id
      WHERE i.product_id = ? AND i.status = 'active'
      GROUP BY u.id
      ORDER BY total_invested DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [productId, limit]);
  }

  /**
   * Check if user can invest in product
   * @param {number} userId - User ID
   * @param {number} productId - Product ID
   * @param {number} amount - Investment amount
   * @returns {Promise<Object>} Investment validation result
   */
  static async validateInvestment(userId, productId, amount) {
    // Get product details
    const productQuery = 'SELECT * FROM investment_products WHERE id = ? AND is_active = TRUE';
    const products = await executeQuery(productQuery, [productId]);
    
    if (products.length === 0) {
      return { valid: false, reason: 'Product not found or inactive' };
    }

    const product = products[0];

    // Check minimum investment
    if (amount < product.minimum_investment) {
      return { 
        valid: false, 
        reason: `Minimum investment is $${product.minimum_investment}` 
      };
    }

    // Check maximum investment
    if (product.maximum_investment && amount > product.maximum_investment) {
      return { 
        valid: false, 
        reason: `Maximum investment is $${product.maximum_investment}` 
      };
    }

    // Check user's existing investment in this product
    const existingQuery = `
      SELECT COALESCE(SUM(amount), 0) as total_invested
      FROM investments 
      WHERE user_id = ? AND product_id = ? AND status = 'active'
    `;
    
    const existingResult = await executeQuery(existingQuery, [userId, productId]);
    const totalInvested = existingResult[0].total_invested;

    // Check if adding this amount would exceed maximum
    if (product.maximum_investment && (totalInvested + amount) > product.maximum_investment) {
      return { 
        valid: false, 
        reason: `Total investment would exceed maximum of $${product.maximum_investment}` 
      };
    }

    return { 
      valid: true, 
      product, 
      totalInvested,
      remainingLimit: product.maximum_investment ? product.maximum_investment - totalInvested : null
    };
  }

  /**
   * Get user's investment history
   * @param {number} userId - User ID
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Investment history
   */
  static async getInvestmentHistory(userId, limit = 50) {
    const query = `
      SELECT 
        i.*,
        p.name as product_name,
        p.category as product_category,
        p.risk_level as product_risk_level,
        (i.current_value - i.amount) as gain_loss,
        ((i.current_value - i.amount) / i.amount * 100) as gain_loss_percentage
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      WHERE i.user_id = ?
      ORDER BY i.investment_date DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [userId, limit]);
  }

  /**
   * Get portfolio snapshots for historical tracking
   * @param {number} userId - User ID
   * @param {number} days - Number of days to look back
   * @returns {Promise<Array>} Portfolio snapshots
   */
  static async getPortfolioSnapshots(userId, days = 30) {
    const query = `
      SELECT *
      FROM portfolio_snapshots
      WHERE user_id = ? AND snapshot_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
      ORDER BY snapshot_date ASC
    `;
    
    return executeQuery(query, [userId, days]);
  }

  /**
   * Get user investment by product
   * @param {number} userId - User ID
   * @param {number} productId - Product ID
   * @returns {Promise<Object|null>} User investment for the product
   */
  static async getUserInvestmentByProduct(userId, productId) {
    const query = `
      SELECT 
        i.*,
        p.name as product_name,
        p.category as product_category,
        p.risk_level as product_risk_level,
        p.current_price as product_current_price,
        (i.units * p.current_price) as current_value,
        ((i.units * p.current_price) - i.amount) as gain_loss,
        (((i.units * p.current_price) - i.amount) / i.amount * 100) as gain_loss_percentage
      FROM investments i
      JOIN investment_products p ON i.product_id = p.id
      WHERE i.user_id = ? AND i.product_id = ? AND i.status = 'active'
      ORDER BY i.investment_date DESC
      LIMIT 1
    `;
    
    const investments = await executeQuery(query, [userId, productId]);
    
    return investments.length > 0 ? investments[0] : null;
  }
}

module.exports = InvestmentModel;
