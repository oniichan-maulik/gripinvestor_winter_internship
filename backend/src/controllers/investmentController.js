/**
 * Investment Controller
 * Handles investment operations and portfolio management
 */

const InvestmentModel = require('../models/investmentModel');
const ProductModel = require('../models/productModel');
const AIService = require('../services/aiService');
const { logger } = require('../config/db');
const { validationResult } = require('express-validator');

class InvestmentController {
  /**
   * Create a new investment
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async createInvestment(req, res) {
    try {
      // Validate input
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { productId, amount } = req.body;
      const userId = req.user.id;

      // Validate investment
      const validation = await InvestmentModel.validateInvestment(userId, productId, amount);
      
      if (!validation.valid) {
        return res.status(400).json({
          success: false,
          message: validation.reason
        });
      }

      const { product } = validation;

      // Create investment
      const investment = await InvestmentModel.createInvestment({
        userId,
        productId,
        amount,
        purchasePrice: product.current_price
      });

      logger.info('Investment created successfully', { 
        investmentId: investment.id, 
        userId, 
        productId, 
        amount 
      });

      res.status(201).json({
        success: true,
        message: 'Investment created successfully',
        data: investment
      });
    } catch (error) {
      logger.error('Investment creation error:', error);
      res.status(500).json({
        success: false,
        message: 'Investment creation failed'
      });
    }
  }

  /**
   * Get user's investments
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getUserInvestments(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        status = 'active',
        productId,
        sortBy = 'investment_date',
        sortOrder = 'DESC'
      } = req.query;

      const investments = await InvestmentModel.getUserInvestments(req.user.id, {
        page: parseInt(page),
        limit: parseInt(limit),
        status,
        productId: productId ? parseInt(productId) : undefined,
        sortBy,
        sortOrder
      });

      res.json({
        success: true,
        data: investments
      });
    } catch (error) {
      logger.error('Get user investments error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch investments'
      });
    }
  }

  /**
   * Get investment by ID
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getInvestmentById(req, res) {
    try {
      const { id } = req.params;
      const investment = await InvestmentModel.getInvestmentById(parseInt(id));

      if (!investment) {
        return res.status(404).json({
          success: false,
          message: 'Investment not found'
        });
      }

      // Check if user owns this investment
      if (investment.user_id !== req.user.id && !req.user.is_admin) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      res.json({
        success: true,
        data: investment
      });
    } catch (error) {
      logger.error('Get investment by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch investment'
      });
    }
  }

  /**
   * Get user's portfolio summary
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getPortfolioSummary(req, res) {
    try {
      const summary = await InvestmentModel.getPortfolioSummary(req.user.id);
      const byCategory = await InvestmentModel.getPortfolioByCategory(req.user.id);
      const byRiskLevel = await InvestmentModel.getPortfolioByRiskLevel(req.user.id);
      const performance = await InvestmentModel.getPortfolioPerformance(req.user.id, 30);

      res.json({
        success: true,
        data: {
          summary,
          breakdown: {
            byCategory,
            byRiskLevel
          },
          performance
        }
      });
    } catch (error) {
      logger.error('Get portfolio summary error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch portfolio summary'
      });
    }
  }

  /**
   * Get AI-powered portfolio insights
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getPortfolioInsights(req, res) {
    try {
      // Get portfolio data
      const summary = await InvestmentModel.getPortfolioSummary(req.user.id);
      const investments = await InvestmentModel.getUserInvestments(req.user.id, { limit: 100 });
      const byCategory = await InvestmentModel.getPortfolioByCategory(req.user.id);
      const byRiskLevel = await InvestmentModel.getPortfolioByRiskLevel(req.user.id);

      const portfolioData = {
        totalInvested: summary.total_invested,
        currentValue: summary.current_value,
        investments: investments.investments,
        riskAppetite: req.user.risk_appetite,
        breakdown: {
          byCategory,
          byRiskLevel
        }
      };

      // Generate AI insights
      const insights = await AIService.generatePortfolioInsights(portfolioData);

      res.json({
        success: true,
        data: {
          insights,
          portfolioData: {
            summary,
            breakdown: portfolioData.breakdown
          }
        }
      });
    } catch (error) {
      logger.error('Get portfolio insights error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate portfolio insights'
      });
    }
  }

  /**
   * Sell investment
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async sellInvestment(req, res) {
    try {
      const { id } = req.params;
      const { sellPrice } = req.body;

      if (!sellPrice || sellPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Valid sell price is required'
        });
      }

      // Get investment to verify ownership
      const investment = await InvestmentModel.getInvestmentById(parseInt(id));
      
      if (!investment) {
        return res.status(404).json({
          success: false,
          message: 'Investment not found'
        });
      }

      if (investment.user_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Access denied'
        });
      }

      if (investment.status !== 'active') {
        return res.status(400).json({
          success: false,
          message: 'Investment is not active'
        });
      }

      // Sell investment
      const result = await InvestmentModel.sellInvestment(parseInt(id), sellPrice);

      logger.info('Investment sold successfully', { 
        investmentId: id, 
        userId: req.user.id, 
        sellPrice 
      });

      res.json({
        success: true,
        message: 'Investment sold successfully',
        data: result
      });
    } catch (error) {
      logger.error('Sell investment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to sell investment'
      });
    }
  }

  /**
   * Get investment history
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getInvestmentHistory(req, res) {
    try {
      const { limit = 50 } = req.query;
      const history = await InvestmentModel.getInvestmentHistory(req.user.id, parseInt(limit));

      res.json({
        success: true,
        data: history
      });
    } catch (error) {
      logger.error('Get investment history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch investment history'
      });
    }
  }

  /**
   * Get portfolio snapshots
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getPortfolioSnapshots(req, res) {
    try {
      const { days = 30 } = req.query;
      const snapshots = await InvestmentModel.getPortfolioSnapshots(req.user.id, parseInt(days));

      res.json({
        success: true,
        data: snapshots
      });
    } catch (error) {
      logger.error('Get portfolio snapshots error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch portfolio snapshots'
      });
    }
  }

  /**
   * Get investment statistics for a product (Admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProductInvestmentStats(req, res) {
    try {
      const { productId } = req.params;
      
      // Check if product exists
      const productExists = await ProductModel.productExists(parseInt(productId));
      if (!productExists) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      const stats = await InvestmentModel.getProductInvestmentStats(parseInt(productId));
      const topInvestors = await InvestmentModel.getTopInvestors(parseInt(productId), 10);

      res.json({
        success: true,
        data: {
          stats,
          topInvestors
        }
      });
    } catch (error) {
      logger.error('Get product investment stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch product investment statistics'
      });
    }
  }

  /**
   * Update investment current values (Admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async updateInvestmentValues(req, res) {
    try {
      const { productId, newPrice } = req.body;

      if (!productId || !newPrice || newPrice <= 0) {
        return res.status(400).json({
          success: false,
          message: 'Product ID and valid new price are required'
        });
      }

      // Get all active investments for this product
      const query = `
        SELECT i.*, p.current_price as old_price
        FROM investments i
        JOIN investment_products p ON i.product_id = p.id
        WHERE i.product_id = ? AND i.status = 'active'
      `;
      
      const { executeQuery } = require('../config/db');
      const investments = await executeQuery(query, [productId]);

      if (investments.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'No active investments found for this product'
        });
      }

      // Update product price
      await ProductModel.updateProduct(productId, { current_price: newPrice });

      // Update investment current values
      const updatePromises = investments.map(investment => {
        const newCurrentValue = investment.units * newPrice;
        return InvestmentModel.updateCurrentValue(investment.id, newCurrentValue);
      });

      await Promise.all(updatePromises);

      logger.info('Investment values updated', { 
        productId, 
        newPrice, 
        updatedInvestments: investments.length,
        updatedBy: req.user.id 
      });

      res.json({
        success: true,
        message: 'Investment values updated successfully',
        data: {
          productId,
          newPrice,
          updatedInvestments: investments.length
        }
      });
    } catch (error) {
      logger.error('Update investment values error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update investment values'
      });
    }
  }

  /**
   * Get investment validation info
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async validateInvestment(req, res) {
    try {
      const { productId, amount } = req.query;

      if (!productId || !amount) {
        return res.status(400).json({
          success: false,
          message: 'Product ID and amount are required'
        });
      }

      const validation = await InvestmentModel.validateInvestment(
        req.user.id, 
        parseInt(productId), 
        parseFloat(amount)
      );

      res.json({
        success: true,
        data: validation
      });
    } catch (error) {
      logger.error('Validate investment error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to validate investment'
      });
    }
  }

  /**
   * Get user investment by product
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getUserInvestmentByProduct(req, res) {
    try {
      const { productId } = req.params;
      const userId = req.user.id;

      // Validate input
      if (!productId) {
        return res.status(400).json({
          success: false,
          message: 'Product ID is required'
        });
      }

      // Get user's investment for this product
      const investment = await InvestmentModel.getUserInvestmentByProduct(userId, productId);

      if (investment) {
        res.json({
          success: true,
          data: investment
        });
      } else {
        res.json({
          success: true,
          data: null,
          message: 'No investment found for this product'
        });
      }
    } catch (error) {
      logger.error('Error getting user investment by product:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}

module.exports = InvestmentController;
