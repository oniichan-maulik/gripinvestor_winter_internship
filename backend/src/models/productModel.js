/**
 * Product Model
 * Handles all investment product-related database operations
 */

const { executeQuery, executeTransaction } = require('../config/db');

// ORDER BY cannot be parameterized, so only these columns may reach it
const SORTABLE_FIELDS = ['created_at', 'name', 'expected_return', 'current_price', 'minimum_investment', 'risk_level', 'category'];

class ProductModel {
  /**
   * Create a new investment product
   * @param {Object} productData - Product data
   * @returns {Promise<Object>} Created product
   */
  static async createProduct(productData) {
    const {
      name,
      description,
      category,
      riskLevel,
      expectedReturn,
      minimumInvestment,
      maximumInvestment,
      currentPrice,
      currency = 'USD',
      createdBy
    } = productData;

    const query = `
      INSERT INTO investment_products (
        name, description, category, risk_level, expected_return,
        minimum_investment, maximum_investment, current_price, currency, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      name,
      description,
      category,
      riskLevel,
      expectedReturn,
      minimumInvestment,
      maximumInvestment,
      currentPrice,
      currency,
      createdBy
    ];

    const result = await executeQuery(query, params);
    return this.getProductById(result.insertId);
  }

  /**
   * Get product by ID
   * @param {number} productId - Product ID
   * @returns {Promise<Object|null>} Product object or null
   */
  static async getProductById(productId) {
    const query = `
      SELECT 
        p.*,
        u.first_name as created_by_name,
        u.last_name as created_by_last_name
      FROM investment_products p
      LEFT JOIN users u ON p.created_by = u.id
      WHERE p.id = ? AND p.is_active = TRUE
    `;
    
    const products = await executeQuery(query, [productId]);
    return products.length > 0 ? products[0] : null;
  }

  /**
   * Get all active products with pagination
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Products with pagination info
   */
  static async getAllProducts(options = {}) {
    const {
      page = 1,
      limit = 20,
      category,
      riskLevel,
      minPrice,
      maxPrice,
      search,
      sortBy = 'created_at',
      sortOrder = 'DESC'
    } = options;

    const orderBy = SORTABLE_FIELDS.includes(sortBy) ? sortBy : 'created_at';
    const direction = String(sortOrder).toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const offset = (page - 1) * limit;
    let whereConditions = ['p.is_active = TRUE'];
    let params = [];

    // Add filters
    if (category) {
      whereConditions.push('p.category = ?');
      params.push(category);
    }

    if (riskLevel) {
      whereConditions.push('p.risk_level = ?');
      params.push(riskLevel);
    }

    if (minPrice) {
      whereConditions.push('p.current_price >= ?');
      params.push(minPrice);
    }

    if (maxPrice) {
      whereConditions.push('p.current_price <= ?');
      params.push(maxPrice);
    }

    if (search) {
      whereConditions.push('(p.name LIKE ? OR p.description LIKE ? OR p.category LIKE ?)');
      params.push(...Array(3).fill(`%${search}%`));
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) as total
      FROM investment_products p
      ${whereClause}
    `;
    
    const countResult = await executeQuery(countQuery, params);
    const total = countResult[0].total;

    // Get products
    const query = `
      SELECT 
        p.*,
        u.first_name as created_by_name,
        u.last_name as created_by_last_name,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN users u ON p.created_by = u.id
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      ${whereClause}
      GROUP BY p.id
      ORDER BY p.${orderBy} ${direction}, p.id DESC
      LIMIT ? OFFSET ?
    `;

    params.push(limit, offset);
    const products = await executeQuery(query, params);

    return {
      products,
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
   * Update product
   * @param {number} productId - Product ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object|null>} Updated product
   */
  static async updateProduct(productId, updateData) {
    const allowedFields = [
      'name', 'description', 'category', 'risk_level', 'expected_return',
      'minimum_investment', 'maximum_investment', 'current_price', 'currency', 'is_active'
    ];
    
    const updates = [];
    const params = [];

    Object.keys(updateData).forEach(key => {
      // The API sends camelCase, the columns are snake_case
      const column = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);
      if (allowedFields.includes(column) && updateData[key] !== undefined) {
        updates.push(`${column} = ?`);
        params.push(updateData[key]);
      }
    });

    if (updates.length === 0) {
      return this.getProductById(productId);
    }

    params.push(productId);
    const query = `UPDATE investment_products SET ${updates.join(', ')} WHERE id = ?`;
    
    await executeQuery(query, params);
    return this.getProductById(productId);
  }

  /**
   * Delete product (soft delete)
   * @param {number} productId - Product ID
   * @returns {Promise<boolean>} Delete success
   */
  static async deleteProduct(productId) {
    const query = 'UPDATE investment_products SET is_active = FALSE WHERE id = ?';
    const result = await executeQuery(query, [productId]);
    return result.affectedRows > 0;
  }

  /**
   * Get products by category
   * @param {string} category - Product category
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Products in category
   */
  static async getProductsByCategory(category, limit = 10) {
    const query = `
      SELECT 
        p.*,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      WHERE p.category = ? AND p.is_active = TRUE
      GROUP BY p.id
      ORDER BY p.created_at DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [category, limit]);
  }

  /**
   * Get products by risk level
   * @param {string} riskLevel - Risk level
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Products with risk level
   */
  static async getProductsByRiskLevel(riskLevel, limit = 10) {
    const query = `
      SELECT 
        p.*,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      WHERE p.risk_level = ? AND p.is_active = TRUE
      GROUP BY p.id
      ORDER BY p.expected_return DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [riskLevel, limit]);
  }

  /**
   * Search products
   * @param {string} searchTerm - Search term
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Matching products
   */
  static async searchProducts(searchTerm, limit = 20) {
    const query = `
      SELECT 
        p.*,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      WHERE p.is_active = TRUE 
        AND (p.name LIKE ? OR p.description LIKE ? OR p.category LIKE ?)
      GROUP BY p.id
      ORDER BY p.name ASC
      LIMIT ?
    `;
    
    const searchPattern = `%${searchTerm}%`;
    return executeQuery(query, [searchPattern, searchPattern, searchPattern, limit]);
  }

  /**
   * Get popular products (most invested)
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Popular products
   */
  static async getPopularProducts(limit = 10) {
    const query = `
      SELECT 
        p.*,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      WHERE p.is_active = TRUE
      GROUP BY p.id
      ORDER BY total_invested DESC, total_investments DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [limit]);
  }

  /**
   * Get product statistics
   * @param {number} productId - Product ID
   * @returns {Promise<Object>} Product statistics
   */
  static async getProductStats(productId) {
    const query = `
      SELECT 
        COUNT(i.id) as total_investments,
        COUNT(DISTINCT i.user_id) as unique_investors,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(AVG(i.amount), 0) as average_investment,
        COALESCE(MIN(i.amount), 0) as min_investment,
        COALESCE(MAX(i.amount), 0) as max_investment,
        COALESCE(SUM(i.current_value), 0) as current_total_value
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
      current_total_value: 0
    };
  }

  /**
   * Get product performance over time
   * @param {number} productId - Product ID
   * @param {number} days - Number of days to look back
   * @returns {Promise<Array>} Performance data
   */
  static async getProductPerformance(productId, days = 30) {
    const query = `
      SELECT 
        DATE(i.investment_date) as date,
        COUNT(i.id) as daily_investments,
        COALESCE(SUM(i.amount), 0) as daily_invested,
        COALESCE(AVG(i.amount), 0) as avg_daily_investment
      FROM investments i
      WHERE i.product_id = ? 
        AND i.investment_date >= DATE_SUB(NOW(), INTERVAL ? DAY)
        AND i.status = 'active'
      GROUP BY DATE(i.investment_date)
      ORDER BY date ASC
    `;
    
    return executeQuery(query, [productId, days]);
  }

  /**
   * Get categories with product counts
   * @returns {Promise<Array>} Categories with counts
   */
  static async getCategories() {
    const query = `
      SELECT 
        category,
        COUNT(DISTINCT p.id) as product_count,
        COALESCE(SUM(CASE WHEN i.status = 'active' THEN i.amount ELSE 0 END), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id
      WHERE p.is_active = TRUE
      GROUP BY category
      ORDER BY product_count DESC
    `;
    
    return executeQuery(query);
  }

  /**
   * Get risk levels with product counts
   * @returns {Promise<Array>} Risk levels with counts
   */
  static async getRiskLevels() {
    const query = `
      SELECT 
        risk_level,
        COUNT(*) as product_count,
        COALESCE(AVG(expected_return), 0) as avg_expected_return
      FROM investment_products
      WHERE is_active = TRUE
      GROUP BY risk_level
      ORDER BY 
        CASE risk_level 
          WHEN 'low' THEN 1 
          WHEN 'medium' THEN 2 
          WHEN 'high' THEN 3 
        END
    `;
    
    return executeQuery(query);
  }

  /**
   * Check if product exists and is active
   * @param {number} productId - Product ID
   * @returns {Promise<boolean>} Product exists and is active
   */
  static async productExists(productId) {
    const query = 'SELECT id FROM investment_products WHERE id = ? AND is_active = TRUE';
    const result = await executeQuery(query, [productId]);
    return result.length > 0;
  }

  /**
   * Get products suitable for user's risk appetite
   * @param {string} riskAppetite - User's risk appetite
   * @param {number} limit - Limit results
   * @returns {Promise<Array>} Suitable products
   */
  static async getProductsForRiskAppetite(riskAppetite, limit = 10) {
    let riskLevels = [];
    
    switch (riskAppetite) {
      case 'conservative':
        riskLevels = ['low'];
        break;
      case 'moderate':
        riskLevels = ['low', 'medium'];
        break;
      case 'aggressive':
        riskLevels = ['medium', 'high'];
        break;
      default:
        riskLevels = ['low', 'medium', 'high'];
    }

    const placeholders = riskLevels.map(() => '?').join(',');
    const query = `
      SELECT 
        p.*,
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested
      FROM investment_products p
      LEFT JOIN investments i ON p.id = i.product_id AND i.status = 'active'
      WHERE p.risk_level IN (${placeholders}) AND p.is_active = TRUE
      GROUP BY p.id
      ORDER BY p.expected_return DESC
      LIMIT ?
    `;
    
    return executeQuery(query, [...riskLevels, limit]);
  }
}

module.exports = ProductModel;
