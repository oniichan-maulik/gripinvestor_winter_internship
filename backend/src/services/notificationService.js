/**
 * Notification Service
 * Handles various types of notifications including email, SMS, and in-app notifications
 */

const nodemailer = require('nodemailer');
const logger = require('../utils/logger');
const { executeQuery } = require('../config/db');

class NotificationService {
  constructor() {
    this.emailTransporter = this.createEmailTransporter();
  }

  /**
   * Create email transporter
   */
  createEmailTransporter() {
    return nodemailer.createTransporter({
      host: process.env.EMAIL_HOST || 'smtp.gmail.com',
      port: process.env.EMAIL_PORT || 587,
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD
      }
    });
  }

  /**
   * Send email notification
   */
  async sendEmail(to, subject, html, text = null) {
    try {
      const mailOptions = {
        from: process.env.EMAIL_FROM || 'noreply@investmentplatform.com',
        to,
        subject,
        html,
        text: text || this.stripHtml(html)
      };

      const result = await this.emailTransporter.sendMail(mailOptions);
      
      logger.info('Email sent successfully', {
        to,
        subject,
        messageId: result.messageId
      });

      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      logger.error('Error sending email:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Send welcome email
   */
  async sendWelcomeEmail(user) {
    const subject = 'Welcome to Mini Investment Platform!';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Welcome to Mini Investment Platform!</h2>
        <p>Hello ${user.firstName},</p>
        <p>Thank you for joining our investment platform. We're excited to help you grow your wealth!</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #374151;">Your Account Details:</h3>
          <p><strong>Email:</strong> ${user.email}</p>
          <p><strong>Risk Appetite:</strong> ${user.riskAppetite}</p>
          <p><strong>Account Created:</strong> ${new Date(user.createdAt).toLocaleDateString()}</p>
        </div>
        
        <p>To get started, please verify your email address by clicking the link below:</p>
        <a href="${process.env.FRONTEND_URL}/auth/verify-email/${user.verificationToken}" 
           style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Verify Email Address
        </a>
        
        <p style="margin-top: 30px;">If you have any questions, feel free to contact our support team.</p>
        <p>Best regards,<br>The Investment Platform Team</p>
      </div>
    `;

    return await this.sendEmail(user.email, subject, html);
  }

  /**
   * Send investment confirmation email
   */
  async sendInvestmentConfirmationEmail(user, investment, product) {
    const subject = 'Investment Confirmation';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Investment Confirmation</h2>
        <p>Hello ${user.firstName},</p>
        <p>Your investment has been successfully processed!</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #374151;">Investment Details:</h3>
          <p><strong>Product:</strong> ${product.name}</p>
          <p><strong>Category:</strong> ${product.category}</p>
          <p><strong>Amount Invested:</strong> $${investment.amount.toLocaleString()}</p>
          <p><strong>Units Purchased:</strong> ${investment.units.toFixed(4)}</p>
          <p><strong>Investment Date:</strong> ${new Date(investment.investmentDate).toLocaleDateString()}</p>
          <p><strong>Expected Return:</strong> ${product.expectedReturn}%</p>
        </div>
        
        <p>You can view your portfolio and track your investments in your dashboard.</p>
        <a href="${process.env.FRONTEND_URL}/main/investments" 
           style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Portfolio
        </a>
        
        <p style="margin-top: 30px;">Thank you for investing with us!</p>
        <p>Best regards,<br>The Investment Platform Team</p>
      </div>
    `;

    return await this.sendEmail(user.email, subject, html);
  }

  /**
   * Send portfolio performance update
   */
  async sendPortfolioPerformanceUpdate(user, portfolioData) {
    const subject = 'Portfolio Performance Update';
    const totalReturn = portfolioData.totalGainLoss || 0;
    const returnPercentage = portfolioData.overallReturnPercentage || 0;
    const isPositive = totalReturn >= 0;
    
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Portfolio Performance Update</h2>
        <p>Hello ${user.firstName},</p>
        <p>Here's your latest portfolio performance:</p>
        
        <div style="background-color: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #374151;">Portfolio Summary:</h3>
          <p><strong>Total Invested:</strong> $${portfolioData.totalInvested?.toLocaleString() || '0'}</p>
          <p><strong>Current Value:</strong> $${portfolioData.currentValue?.toLocaleString() || '0'}</p>
          <p><strong>Total Return:</strong> 
            <span style="color: ${isPositive ? '#059669' : '#dc2626'};">
              $${totalReturn.toLocaleString()} (${returnPercentage.toFixed(2)}%)
            </span>
          </p>
          <p><strong>Active Investments:</strong> ${portfolioData.totalInvestments || 0}</p>
        </div>
        
        ${portfolioData.insights ? `
        <div style="background-color: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0;">
          <h4 style="color: #92400e;">AI Insights:</h4>
          <p>${portfolioData.insights.riskAnalysis || 'Your portfolio is performing well.'}</p>
          ${portfolioData.insights.recommendations ? `
          <p><strong>Recommendations:</strong></p>
          <ul>
            ${portfolioData.insights.recommendations.map(rec => `<li>${rec}</li>`).join('')}
          </ul>
          ` : ''}
        </div>
        ` : ''}
        
        <a href="${process.env.FRONTEND_URL}/main/investments" 
           style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          View Detailed Portfolio
        </a>
        
        <p style="margin-top: 30px;">Keep up the great work with your investments!</p>
        <p>Best regards,<br>The Investment Platform Team</p>
      </div>
    `;

    return await this.sendEmail(user.email, subject, html);
  }

  /**
   * Send password reset email
   */
  async sendPasswordResetEmail(user, resetToken) {
    const subject = 'Password Reset Request';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Password Reset Request</h2>
        <p>Hello ${user.firstName},</p>
        <p>We received a request to reset your password for your investment platform account.</p>
        
        <p>Click the button below to reset your password:</p>
        <a href="${process.env.FRONTEND_URL}/auth/reset-password/${resetToken}" 
           style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Reset Password
        </a>
        
        <p style="margin-top: 20px; color: #6b7280;">
          <strong>Important:</strong> This link will expire in 1 hour for security reasons.
        </p>
        
        <p>If you didn't request this password reset, please ignore this email or contact our support team.</p>
        
        <p style="margin-top: 30px;">Best regards,<br>The Investment Platform Team</p>
      </div>
    `;

    return await this.sendEmail(user.email, subject, html);
  }

  /**
   * Send security alert email
   */
  async sendSecurityAlertEmail(user, alertType, details) {
    const subject = 'Security Alert - Investment Platform';
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">Security Alert</h2>
        <p>Hello ${user.firstName},</p>
        <p>We detected ${alertType} on your account:</p>
        
        <div style="background-color: #fef2f2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
          <h3 style="color: #dc2626;">Alert Details:</h3>
          <p><strong>Type:</strong> ${alertType}</p>
          <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
          <p><strong>Details:</strong> ${details}</p>
        </div>
        
        <p>If this activity was not authorized by you, please:</p>
        <ol>
          <li>Change your password immediately</li>
          <li>Review your recent account activity</li>
          <li>Contact our support team</li>
        </ol>
        
        <a href="${process.env.FRONTEND_URL}/main/profile" 
           style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
          Secure My Account
        </a>
        
        <p style="margin-top: 30px;">Best regards,<br>The Investment Platform Security Team</p>
      </div>
    `;

    return await this.sendEmail(user.email, subject, html);
  }

  /**
   * Create in-app notification
   */
  async createInAppNotification(userId, type, title, message, data = {}) {
    try {
      const query = `
        INSERT INTO notifications (user_id, type, title, message, data, created_at)
        VALUES (?, ?, ?, ?, ?, NOW())
      `;
      
      await executeQuery(query, [
        userId,
        type,
        title,
        message,
        JSON.stringify(data)
      ]);
      
      logger.info('In-app notification created', {
        userId,
        type,
        title
      });
      
      return { success: true };
    } catch (error) {
      logger.error('Error creating in-app notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Get user notifications
   */
  async getUserNotifications(userId, limit = 50, offset = 0) {
    try {
      const query = `
        SELECT id, type, title, message, data, is_read, created_at
        FROM notifications 
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT ? OFFSET ?
      `;
      
      const notifications = await executeQuery(query, [userId, limit, offset]);
      
      return {
        success: true,
        data: notifications.map(notification => ({
          ...notification,
          data: JSON.parse(notification.data || '{}')
        }))
      };
    } catch (error) {
      logger.error('Error getting user notifications:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Mark notification as read
   */
  async markNotificationAsRead(notificationId, userId) {
    try {
      const query = `
        UPDATE notifications 
        SET is_read = 1, read_at = NOW()
        WHERE id = ? AND user_id = ?
      `;
      
      await executeQuery(query, [notificationId, userId]);
      
      return { success: true };
    } catch (error) {
      logger.error('Error marking notification as read:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Send bulk notifications
   */
  async sendBulkNotifications(users, type, title, message, data = {}) {
    try {
      const results = [];
      
      for (const user of users) {
        const result = await this.createInAppNotification(
          user.id,
          type,
          title,
          message,
          data
        );
        results.push({ userId: user.id, ...result });
      }
      
      logger.info('Bulk notifications sent', {
        totalUsers: users.length,
        type,
        title
      });
      
      return {
        success: true,
        data: results
      };
    } catch (error) {
      logger.error('Error sending bulk notifications:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  /**
   * Strip HTML tags from text
   */
  stripHtml(html) {
    return html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  }

  /**
   * Schedule notification
   */
  async scheduleNotification(userId, type, title, message, scheduledFor, data = {}) {
    try {
      const query = `
        INSERT INTO scheduled_notifications (user_id, type, title, message, data, scheduled_for, created_at)
        VALUES (?, ?, ?, ?, ?, ?, NOW())
      `;
      
      await executeQuery(query, [
        userId,
        type,
        title,
        message,
        JSON.stringify(data),
        scheduledFor
      ]);
      
      return { success: true };
    } catch (error) {
      logger.error('Error scheduling notification:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }
}

module.exports = new NotificationService();
