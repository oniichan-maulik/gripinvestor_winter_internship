/**
 * Product Controller
 * Handles investment product operations and AI-powered features
 */

const ProductModel = require('../models/productModel');
const AIService = require('../services/aiService');
const { logger } = require('../config/db');
const { validationResult } = require('express-validator');

class ProductController {
  /**
   * Create a new investment product (Admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async createProduct(req, res) {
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

      const {
        name,
        description,
        category,
        riskLevel,
        expectedReturn,
        minimumInvestment,
        maximumInvestment,
        currentPrice,
        currency = 'USD'
      } = req.body;

      // Generate AI description if not provided
      let finalDescription = description;
      if (!description) {
        try {
          finalDescription = await AIService.generateProductDescription({
            name,
            category,
            riskLevel,
            expectedReturn,
            minimumInvestment
          });
        } catch (aiError) {
          logger.warn('AI description generation failed, using fallback:', aiError);
          finalDescription = `The ${name} is a ${category} investment product with ${riskLevel} risk level and ${expectedReturn}% expected return.`;
        }
      }

      // Create product
      const product = await ProductModel.createProduct({
        name,
        description: finalDescription,
        category,
        riskLevel,
        expectedReturn,
        minimumInvestment,
        maximumInvestment,
        currentPrice,
        currency,
        createdBy: req.user.id
      });

      logger.info('Product created successfully', { 
        productId: product.id, 
        name: product.name,
        createdBy: req.user.id 
      });

      res.status(201).json({
        success: true,
        message: 'Product created successfully',
        data: product
      });
    } catch (error) {
      logger.error('Product creation error:', error);
      res.status(500).json({
        success: false,
        message: 'Product creation failed'
      });
    }
  }

  /**
   * Get all products with filtering and pagination
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getAllProducts(req, res) {
    try {
      const {
        page = 1,
        limit = 20,
        category,
        riskLevel,
        minPrice,
        maxPrice,
        sortBy = 'created_at',
        sortOrder = 'DESC',
        search
      } = req.query;

      let products;
      
      if (search) {
        // Search products
        products = await ProductModel.searchProducts(search, parseInt(limit));
        res.json({
          success: true,
          data: {
            products,
            pagination: {
              page: 1,
              limit: parseInt(limit),
              total: products.length,
              totalPages: 1,
              hasNext: false,
              hasPrev: false
            }
          }
        });
      } else {
        // Get products with filters
        products = await ProductModel.getAllProducts({
          page: parseInt(page),
          limit: parseInt(limit),
          category,
          riskLevel,
          minPrice: minPrice ? parseFloat(minPrice) : undefined,
          maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
          sortBy,
          sortOrder
        });

        res.json({
          success: true,
          data: products
        });
      }
    } catch (error) {
      logger.error('Get products error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch products'
      });
    }
  }

  /**
   * Get product by ID
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProductById(req, res) {
    try {
      const { id } = req.params;
      const product = await ProductModel.getProductById(parseInt(id));

      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      // Get product statistics
      const stats = await ProductModel.getProductStats(parseInt(id));
      const performance = await ProductModel.getProductPerformance(parseInt(id), 30);

      res.json({
        success: true,
        data: {
          ...product,
          stats,
          performance
        }
      });
    } catch (error) {
      logger.error('Get product by ID error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch product'
      });
    }
  }

  /**
   * Update product (Admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const errors = validationResult(req);
      
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      // Check if product exists
      const existingProduct = await ProductModel.getProductById(parseInt(id));
      if (!existingProduct) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      const updateData = req.body;
      
      // Generate AI description if description is being updated
      if (updateData.description === '' || updateData.description === null) {
        try {
          const productData = {
            name: updateData.name || existingProduct.name,
            category: updateData.category || existingProduct.category,
            riskLevel: updateData.riskLevel || existingProduct.risk_level,
            expectedReturn: updateData.expectedReturn || existingProduct.expected_return,
            minimumInvestment: updateData.minimumInvestment || existingProduct.minimum_investment
          };
          
          updateData.description = await AIService.generateProductDescription(productData);
        } catch (aiError) {
          logger.warn('AI description generation failed during update:', aiError);
        }
      }

      const updatedProduct = await ProductModel.updateProduct(parseInt(id), updateData);

      logger.info('Product updated successfully', { 
        productId: id, 
        updatedBy: req.user.id 
      });

      res.json({
        success: true,
        message: 'Product updated successfully',
        data: updatedProduct
      });
    } catch (error) {
      logger.error('Product update error:', error);
      res.status(500).json({
        success: false,
        message: 'Product update failed'
      });
    }
  }

  /**
   * Delete product (Admin only)
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async deleteProduct(req, res) {
    try {
      const { id } = req.params;

      // Check if product exists
      const existingProduct = await ProductModel.getProductById(parseInt(id));
      if (!existingProduct) {
        return res.status(404).json({
          success: false,
          message: 'Product not found'
        });
      }

      const success = await ProductModel.deleteProduct(parseInt(id));

      if (!success) {
        return res.status(500).json({
          success: false,
          message: 'Product deletion failed'
        });
      }

      logger.info('Product deleted successfully', { 
        productId: id, 
        deletedBy: req.user.id 
      });

      res.json({
        success: true,
        message: 'Product deleted successfully'
      });
    } catch (error) {
      logger.error('Product deletion error:', error);
      res.status(500).json({
        success: false,
        message: 'Product deletion failed'
      });
    }
  }

  /**
   * Get products by category
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProductsByCategory(req, res) {
    try {
      const { category } = req.params;
      const { limit = 10 } = req.query;

      const products = await ProductModel.getProductsByCategory(category, parseInt(limit));

      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      logger.error('Get products by category error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch products by category'
      });
    }
  }

  /**
   * Get products by risk level
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProductsByRiskLevel(req, res) {
    try {
      const { riskLevel } = req.params;
      const { limit = 10 } = req.query;

      const products = await ProductModel.getProductsByRiskLevel(riskLevel, parseInt(limit));

      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      logger.error('Get products by risk level error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch products by risk level'
      });
    }
  }

  /**
   * Get popular products
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getPopularProducts(req, res) {
    try {
      const { limit = 10 } = req.query;
      const products = await ProductModel.getPopularProducts(parseInt(limit));

      res.json({
        success: true,
        data: products
      });
    } catch (error) {
      logger.error('Get popular products error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch popular products'
      });
    }
  }

  /**
   * Get AI-powered product recommendations
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProductRecommendations(req, res) {
    try {
      const { limit = 5 } = req.query;

      // Get user profile
      const userProfile = {
        riskAppetite: req.user.risk_appetite,
        totalInvested: 0, // This would come from user's investment history
        investmentHistory: [] // This would come from user's investment history
      };

      // Get available products
      const availableProducts = await ProductModel.getProductsForRiskAppetite(
        userProfile.riskAppetite, 
        20
      );

      // Generate AI recommendations
      const recommendations = await AIService.generateProductRecommendations(
        userProfile, 
        availableProducts
      );

      res.json({
        success: true,
        data: {
          recommendations: recommendations.slice(0, parseInt(limit)),
          userProfile,
          totalAvailable: availableProducts.length
        }
      });
    } catch (error) {
      logger.error('Get product recommendations error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate product recommendations'
      });
    }
  }

  /**
   * Get product categories
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getCategories(req, res) {
    try {
      const categories = await ProductModel.getCategories();

      res.json({
        success: true,
        data: categories
      });
    } catch (error) {
      logger.error('Get categories error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch categories'
      });
    }
  }

  /**
   * Get risk levels
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getRiskLevels(req, res) {
    try {
      const riskLevels = await ProductModel.getRiskLevels();

      res.json({
        success: true,
        data: riskLevels
      });
    } catch (error) {
      logger.error('Get risk levels error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch risk levels'
      });
    }
  }

  /**
   * Generate AI product description
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async generateProductDescription(req, res) {
    try {
      const { name, category, riskLevel, expectedReturn, minimumInvestment } = req.body;

      if (!name || !category || !riskLevel || !expectedReturn || !minimumInvestment) {
        return res.status(400).json({
          success: false,
          message: 'All fields are required for description generation'
        });
      }

      const description = await AIService.generateProductDescription({
        name,
        category,
        riskLevel,
        expectedReturn,
        minimumInvestment
      });

      res.json({
        success: true,
        data: { description }
      });
    } catch (error) {
      logger.error('Generate product description error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate product description'
      });
    }
  }
}

module.exports = ProductController;
