/**
 * Authentication Routes
 * Handles all authentication-related endpoints
 */

const express = require('express');
const { body } = require('express-validator');
const AuthController = require('../controllers/authController');
const { 
  authenticateToken, 
  verifyEmailToken, 
  verifyResetToken, 
  authRateLimit,
  loginRateLimit
} = require('../middleware/authMiddleware');

const router = express.Router();

// Validation rules
const registerValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .isMobilePhone()
    .withMessage('Valid phone number is required'),
  body('dateOfBirth')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Valid date of birth is required'),
  body('riskAppetite')
    .optional()
    .isIn(['conservative', 'moderate', 'aggressive'])
    .withMessage('Risk appetite must be conservative, moderate, or aggressive')
];

const loginValidation = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email is required'),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
];

const updateProfileValidation = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters'),
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters'),
  body('phone')
    .optional({ values: 'falsy' })
    .isMobilePhone()
    .withMessage('Valid phone number is required'),
  body('dateOfBirth')
    .optional({ values: 'falsy' })
    .isISO8601()
    .withMessage('Valid date of birth is required'),
  body('riskAppetite')
    .optional()
    .isIn(['conservative', 'moderate', 'aggressive'])
    .withMessage('Risk appetite must be conservative, moderate, or aggressive')
];

const newPasswordValidation = [
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('New password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('New password must contain at least one uppercase letter, one lowercase letter, one number, and one special character')
];

const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  ...newPasswordValidation
];

// Public routes
router.post('/register', authRateLimit, registerValidation, AuthController.register);
router.post('/login', loginRateLimit, loginValidation, AuthController.login);
router.post('/request-password-reset', authRateLimit, AuthController.requestPasswordReset);
router.post('/reset-password/:token', verifyResetToken, newPasswordValidation, AuthController.resetPassword);
router.get('/verify-email/:token', verifyEmailToken, AuthController.verifyEmail);

// Password strength analysis (public)
router.post('/analyze-password-strength', AuthController.analyzePasswordStrength);

// Protected routes
router.use(authenticateToken); // All routes below require authentication

router.get('/profile', AuthController.getProfile);
router.put('/profile', updateProfileValidation, AuthController.updateProfile);
router.put('/change-password', changePasswordValidation, AuthController.changePassword);

module.exports = router;
