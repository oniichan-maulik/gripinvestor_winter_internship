/**
 * Investment Routes
 * Handles all investment-related endpoints
 */

const express = require('express');
const { body, query } = require('express-validator');
const InvestmentController = require('../controllers/investmentController');
const { authenticateToken, requireAdmin } = require('../middleware/authMiddleware');

const router = express.Router();

// All routes require authentication
router.use(authenticateToken);

// Validation rules
const createInvestmentValidation = [
  body('productId')
    .isInt({ min: 1 })
    .withMessage('Valid product ID is required'),
  body('amount')
    .isFloat({ min: 1 })
    .withMessage('Investment amount must be at least 1')
];

const sellInvestmentValidation = [
  body('sellPrice')
    .isFloat({ min: 0.01 })
    .withMessage('Valid sell price is required')
];

const updateInvestmentValuesValidation = [
  body('productId')
    .isInt({ min: 1 })
    .withMessage('Valid product ID is required'),
  body('newPrice')
    .isFloat({ min: 0.01 })
    .withMessage('Valid new price is required')
];

// User routes
router.post('/', createInvestmentValidation, InvestmentController.createInvestment);
router.get('/', InvestmentController.getUserInvestments);
router.get('/portfolio/summary', InvestmentController.getPortfolioSummary);
router.get('/portfolio/insights', InvestmentController.getPortfolioInsights);
router.get('/history', InvestmentController.getInvestmentHistory);
router.get('/snapshots', InvestmentController.getPortfolioSnapshots);
router.get('/validate', InvestmentController.validateInvestment);
router.get('/product/:productId/user', InvestmentController.getUserInvestmentByProduct);
router.get('/:id', InvestmentController.getInvestmentById);
router.post('/:id/sell', sellInvestmentValidation, InvestmentController.sellInvestment);

// Admin routes
router.use(requireAdmin);

router.get('/product/:productId/stats', InvestmentController.getProductInvestmentStats);
router.put('/update-values', updateInvestmentValuesValidation, InvestmentController.updateInvestmentValues);

module.exports = router;
