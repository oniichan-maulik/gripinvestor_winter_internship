/**
 * Authentication Controller
 * Handles user authentication, registration, and password management
 */

const UserModel = require('../models/userModel');
const AIService = require('../services/aiService');
const { generateToken } = require('../middleware/authMiddleware');
const { logger } = require('../config/db');
const { validationResult } = require('express-validator');
const nodemailer = require('nodemailer');

// Without SMTP credentials, development logs the links instead of emailing them
const emailConfigured = Boolean(
  process.env.EMAIL_USER
  && process.env.EMAIL_PASSWORD
  && process.env.EMAIL_PASSWORD !== 'your-app-password'
);
const logLinksOnly = !emailConfigured && process.env.NODE_ENV !== 'production';

const emailTransporter = nodemailer.createTransport({
  service: 'gmail', // Change based on your email service
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

class AuthController {
  /**
   * Register a new user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async register(req, res) {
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

      const { email, password, firstName, lastName, phone, dateOfBirth, riskAppetite } = req.body;

      // Check if user already exists
      const existingUser = await UserModel.getUserByEmail(email);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          message: 'User with this email already exists'
        });
      }

      // Create user
      const user = await UserModel.createUser({
        email,
        password,
        firstName,
        lastName,
        phone: phone || null,
        dateOfBirth: dateOfBirth || null,
        riskAppetite
      });

      // Send verification email
      await AuthController.sendVerificationEmail(user.email, user.verification_token);

      logger.info('User registered successfully', { userId: user.id, email: user.email });

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please check your email for verification.',
        data: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          isVerified: user.is_verified
        }
      });
    } catch (error) {
      logger.error('Registration error:', error);
      res.status(500).json({
        success: false,
        message: 'Registration failed'
      });
    }
  }

  /**
   * Login user
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async login(req, res) {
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

      const { email, password } = req.body;

      // Get user with password hash
      const user = await UserModel.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Verify password
      const isPasswordValid = await UserModel.verifyPassword(password, user.password_hash);
      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Invalid email or password'
        });
      }

      // Check if user is verified
      if (!user.is_verified) {
        return res.status(401).json({
          success: false,
          message: 'Please verify your email before logging in'
        });
      }

      // Generate JWT token
      const token = generateToken(user);

      logger.info('User logged in successfully', { userId: user.id, email: user.email });

      res.json({
        success: true,
        message: 'Login successful',
        data: {
          token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.first_name,
            lastName: user.last_name,
            isAdmin: user.is_admin,
            riskAppetite: user.risk_appetite
          }
        }
      });
    } catch (error) {
      logger.error('Login error:', error);
      res.status(500).json({
        success: false,
        message: 'Login failed'
      });
    }
  }

  /**
   * Verify email address
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async verifyEmail(req, res) {
    try {
      if (req.verificationSuccess) {
        res.json({
          success: true,
          message: 'Email verified successfully'
        });
      } else {
        res.status(400).json({
          success: false,
          message: 'Email verification failed'
        });
      }
    } catch (error) {
      logger.error('Email verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Email verification failed'
      });
    }
  }

  /**
   * Request password reset
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async requestPasswordReset(req, res) {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: 'Email is required'
        });
      }

      // Generate reset token
      const resetToken = await UserModel.generateResetToken(email);
      
      if (!resetToken) {
        // Don't reveal if email exists or not
        return res.json({
          success: true,
          message: 'If the email exists, a password reset link has been sent'
        });
      }

      // Send reset email
      await AuthController.sendPasswordResetEmail(email, resetToken);

      logger.info('Password reset requested', { email });

      res.json({
        success: true,
        message: 'If the email exists, a password reset link has been sent'
      });
    } catch (error) {
      logger.error('Password reset request error:', error);
      res.status(500).json({
        success: false,
        message: 'Password reset request failed'
      });
    }
  }

  /**
   * Reset password
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async resetPassword(req, res) {
    try {
      const { newPassword } = req.body;
      const { token } = req.params;
      const errors = validationResult(req);

      if (!newPassword) {
        return res.status(400).json({
          success: false,
          message: 'New password is required'
        });
      }

      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      // Reset password
      const success = await UserModel.resetPassword(token, newPassword);
      
      if (!success) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired reset token'
        });
      }

      logger.info('Password reset successfully', { email: req.resetUser.email });

      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    } catch (error) {
      logger.error('Password reset error:', error);
      res.status(500).json({
        success: false,
        message: 'Password reset failed'
      });
    }
  }

  /**
   * Analyze password strength
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async analyzePasswordStrength(req, res) {
    try {
      const { password } = req.body;

      if (typeof password !== 'string' || !password) {
        return res.status(400).json({
          success: false,
          message: 'Password is required'
        });
      }

      const analysis = AIService.analyzePasswordStrength(password);

      res.json({
        success: true,
        data: analysis
      });
    } catch (error) {
      logger.error('Password analysis error:', error);
      res.status(500).json({
        success: false,
        message: 'Password analysis failed'
      });
    }
  }

  /**
   * Get current user profile
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async getProfile(req, res) {
    try {
      const user = await UserModel.getUserById(req.user.id);
      
      if (!user) {
        return res.status(404).json({
          success: false,
          message: 'User not found'
        });
      }

      res.json({
        success: true,
        data: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          phone: user.phone,
          dateOfBirth: user.date_of_birth,
          riskAppetite: user.risk_appetite,
          isAdmin: user.is_admin,
          isVerified: user.is_verified,
          createdAt: user.created_at
        }
      });
    } catch (error) {
      logger.error('Get profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to get profile'
      });
    }
  }

  /**
   * Update user profile
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async updateProfile(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { firstName, lastName, phone, dateOfBirth, riskAppetite } = req.body;
      
      const updatedUser = await UserModel.updateUser(req.user.id, {
        first_name: firstName,
        last_name: lastName,
        phone: phone === '' ? null : phone,
        date_of_birth: dateOfBirth === '' ? null : dateOfBirth,
        risk_appetite: riskAppetite
      });

      logger.info('Profile updated', { userId: req.user.id });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          id: updatedUser.id,
          email: updatedUser.email,
          firstName: updatedUser.first_name,
          lastName: updatedUser.last_name,
          phone: updatedUser.phone,
          dateOfBirth: updatedUser.date_of_birth,
          riskAppetite: updatedUser.risk_appetite
        }
      });
    } catch (error) {
      logger.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Profile update failed'
      });
    }
  }

  /**
   * Change password
   * @param {Object} req - Express request object
   * @param {Object} res - Express response object
   */
  static async changePassword(req, res) {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array()
        });
      }

      const { currentPassword, newPassword } = req.body;

      // Get user with password hash
      const user = await UserModel.getUserByEmail(req.user.email);
      
      // Verify current password
      const isCurrentPasswordValid = await UserModel.verifyPassword(currentPassword, user.password_hash);
      if (!isCurrentPasswordValid) {
        return res.status(400).json({
          success: false,
          message: 'Current password is incorrect'
        });
      }

      // Update password
      const success = await UserModel.updatePassword(req.user.id, newPassword);
      
      if (!success) {
        return res.status(500).json({
          success: false,
          message: 'Password update failed'
        });
      }

      logger.info('Password changed', { userId: req.user.id });

      res.json({
        success: true,
        message: 'Password changed successfully'
      });
    } catch (error) {
      logger.error('Change password error:', error);
      res.status(500).json({
        success: false,
        message: 'Password change failed'
      });
    }
  }

  /**
   * Send verification email
   * @param {string} email - User email
   * @param {string} token - Verification token
   */
  static async sendVerificationEmail(email, token) {
    try {
      const verificationUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/verify-email/${token}`;

      if (logLinksOnly) {
        logger.warn('Email is not configured; open this link instead', { email, url: verificationUrl });
        return;
      }
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@example.com',
        to: email,
        subject: 'Verify Your Email - Mini Investment Platform',
        html: `
          <h2>Welcome to Mini Investment Platform!</h2>
          <p>Please click the link below to verify your email address:</p>
          <a href="${verificationUrl}" style="background-color: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Verify Email</a>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p>${verificationUrl}</p>
          <p>This link will expire in 24 hours.</p>
        `
      };

      await emailTransporter.sendMail(mailOptions);
      logger.info('Verification email sent', { email });
    } catch (error) {
      logger.error('Failed to send verification email:', error);
      throw error;
    }
  }

  /**
   * Send password reset email
   * @param {string} email - User email
   * @param {string} token - Reset token
   */
  static async sendPasswordResetEmail(email, token) {
    try {
      const resetUrl = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/reset-password/${token}`;

      if (logLinksOnly) {
        logger.warn('Email is not configured; open this link instead', { email, url: resetUrl });
        return;
      }
      
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@example.com',
        to: email,
        subject: 'Password Reset - Mini Investment Platform',
        html: `
          <h2>Password Reset Request</h2>
          <p>You requested a password reset for your account.</p>
          <p>Click the link below to reset your password:</p>
          <a href="${resetUrl}" style="background-color: #dc3545; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Reset Password</a>
          <p>If the button doesn't work, copy and paste this link into your browser:</p>
          <p>${resetUrl}</p>
          <p>This link will expire in 1 hour.</p>
          <p>If you didn't request this reset, please ignore this email.</p>
        `
      };

      await emailTransporter.sendMail(mailOptions);
      logger.info('Password reset email sent', { email });
    } catch (error) {
      logger.error('Failed to send password reset email:', error);
      throw error;
    }
  }
}

module.exports = AuthController;
