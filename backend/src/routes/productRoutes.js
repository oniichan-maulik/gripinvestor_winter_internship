/**
 * Product Routes
 * Handles all investment product-related endpoints
 */

const express = require('express');
const { body, query } = require('express-validator');
const ProductController = require('../controllers/productController');
const { authenticateToken, requireAdmin, optionalAuth } = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const createProductValidation = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Product name must be between 3 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('category')
    .isIn(['stocks', 'bonds', 'mutual_funds', 'etfs', 'real_estate', 'commodities'])
    .withMessage('Valid category is required'),
  body('riskLevel')
    .isIn(['low', 'medium', 'high'])
    .withMessage('Risk level must be low, medium, or high'),
  body('expectedReturn')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Expected return must be between 0 and 100'),
  body('minimumInvestment')
    .isFloat({ min: 1 })
    .withMessage('Minimum investment must be at least 1'),
  body('maximumInvestment')
    .optional({ values: 'falsy' })
    .isFloat({ min: 1 })
    .withMessage('Maximum investment must be at least 1'),
  body('currentPrice')
    .isFloat({ min: 0.01 })
    .withMessage('Current price must be greater than 0'),
  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency must be 3 characters')
];

const updateProductValidation = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Product name must be between 3 and 255 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('category')
    .optional()
    .isIn(['stocks', 'bonds', 'mutual_funds', 'etfs', 'real_estate', 'commodities'])
    .withMessage('Valid category is required'),
  body('riskLevel')
    .optional()
    .isIn(['low', 'medium', 'high'])
    .withMessage('Risk level must be low, medium, or high'),
  body('expectedReturn')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('Expected return must be between 0 and 100'),
  body('minimumInvestment')
    .optional()
    .isFloat({ min: 1 })
    .withMessage('Minimum investment must be at least 1'),
  body('maximumInvestment')
    .optional({ values: 'falsy' })
    .isFloat({ min: 1 })
    .withMessage('Maximum investment must be at least 1'),
  body('currentPrice')
    .optional()
    .isFloat({ min: 0.01 })
    .withMessage('Current price must be greater than 0'),
  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 })
    .withMessage('Currency must be 3 characters'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

const generateDescriptionValidation = [
  body('name')
    .trim()
    .isLength({ min: 3, max: 255 })
    .withMessage('Product name is required'),
  body('category')
    .isIn(['stocks', 'bonds', 'mutual_funds', 'etfs', 'real_estate', 'commodities'])
    .withMessage('Valid category is required'),
  body('riskLevel')
    .isIn(['low', 'medium', 'high'])
    .withMessage('Risk level must be low, medium, or high'),
  body('expectedReturn')
    .isFloat({ min: 0, max: 100 })
    .withMessage('Expected return must be between 0 and 100'),
  body('minimumInvestment')
    .isFloat({ min: 1 })
    .withMessage('Minimum investment must be at least 1')
];

// Public routes (with optional authentication for recommendations)
router.get('/', optionalAuth, ProductController.getAllProducts);
router.get('/categories', ProductController.getCategories);
router.get('/risk-levels', ProductController.getRiskLevels);
router.get('/popular', ProductController.getPopularProducts);
router.get('/category/:category', ProductController.getProductsByCategory);
router.get('/risk-level/:riskLevel', ProductController.getProductsByRiskLevel);
router.get('/:id', ProductController.getProductById);

// Protected routes
router.use(authenticateToken);

// User routes
router.get('/recommendations/ai', ProductController.getProductRecommendations);

// Admin routes
router.use(requireAdmin);

router.post('/', createProductValidation, ProductController.createProduct);
router.put('/:id', updateProductValidation, ProductController.updateProduct);
router.delete('/:id', ProductController.deleteProduct);
router.post('/generate-description', generateDescriptionValidation, ProductController.generateProductDescription);

module.exports = router;
