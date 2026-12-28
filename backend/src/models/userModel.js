/**
 * User Model
 * Handles all user-related database operations
 */

const { executeQuery, executeTransaction } = require('../config/db');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

class UserModel {
  /**
   * Create a new user
   * @param {Object} userData - User data
   * @returns {Promise<Object>} Created user
   */
  static async createUser(userData) {
    const {
      email,
      password,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      riskAppetite = 'moderate'
    } = userData;

    // Hash password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Generate verification token
    const verificationToken = crypto.randomBytes(32).toString('hex');

    const query = `
      INSERT INTO users (
        email, password_hash, first_name, last_name, phone, 
        date_of_birth, risk_appetite, verification_token
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const params = [
      email,
      passwordHash,
      firstName,
      lastName,
      phone,
      dateOfBirth,
      riskAppetite,
      verificationToken
    ];

    const result = await executeQuery(query, params);
    const user = await this.getUserById(result.insertId);
    return { ...user, verification_token: verificationToken };
  }

  /**
   * Get user by ID
   * @param {number} userId - User ID
   * @returns {Promise<Object|null>} User object or null
   */
  static async getUserById(userId) {
    const query = `
      SELECT id, email, first_name, last_name, phone, date_of_birth, 
             risk_appetite, is_admin, is_verified, created_at, updated_at
      FROM users 
      WHERE id = ?
    `;
    
    const users = await executeQuery(query, [userId]);
    return users.length > 0 ? users[0] : null;
  }

  /**
   * Get user by email
   * @param {string} email - User email
   * @returns {Promise<Object|null>} User object or null
   */
  static async getUserByEmail(email) {
    const query = `
      SELECT id, email, password_hash, first_name, last_name, phone, 
             date_of_birth, risk_appetite, is_admin, is_verified, 
             verification_token, created_at, updated_at
      FROM users 
      WHERE email = ?
    `;
    
    const users = await executeQuery(query, [email]);
    return users.length > 0 ? users[0] : null;
  }

  /**
   * Verify user password
   * @param {string} password - Plain text password
   * @param {string} hash - Hashed password
   * @returns {Promise<boolean>} Password match result
   */
  static async verifyPassword(password, hash) {
    return bcrypt.compare(password, hash);
  }

  /**
   * Update user verification status
   * @param {string} verificationToken - Verification token
   * @returns {Promise<boolean>} Update success
   */
  static async verifyUser(verificationToken) {
    const query = `
      UPDATE users 
      SET is_verified = TRUE, verification_token = NULL 
      WHERE verification_token = ? AND is_verified = FALSE
    `;
    
    const result = await executeQuery(query, [verificationToken]);
    return result.affectedRows > 0;
  }

  /**
   * Generate password reset token
   * @param {string} email - User email
   * @returns {Promise<string|null>} Reset token or null
   */
  static async generateResetToken(email) {
    const resetToken = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000); // 1 hour

    const query = `
      UPDATE users 
      SET reset_token = ?, reset_token_expires = ? 
      WHERE email = ?
    `;
    
    const result = await executeQuery(query, [resetToken, expiresAt, email]);
    return result.affectedRows > 0 ? resetToken : null;
  }

  /**
   * Reset user password
   * @param {string} resetToken - Reset token
   * @param {string} newPassword - New password
   * @returns {Promise<boolean>} Reset success
   */
  static async resetPassword(resetToken, newPassword) {
    // Hash new password
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);

    const query = `
      UPDATE users 
      SET password_hash = ?, reset_token = NULL, reset_token_expires = NULL 
      WHERE reset_token = ? AND reset_token_expires > NOW()
    `;
    
    const result = await executeQuery(query, [passwordHash, resetToken]);
    return result.affectedRows > 0;
  }

  /**
   * Update user profile
   * @param {number} userId - User ID
   * @param {Object} updateData - Data to update
   * @returns {Promise<Object|null>} Updated user
   */
  static async updateUser(userId, updateData) {
    const allowedFields = ['first_name', 'last_name', 'phone', 'date_of_birth', 'risk_appetite'];
    const updates = [];
    const params = [];

    Object.keys(updateData).forEach(key => {
      if (allowedFields.includes(key) && updateData[key] !== undefined) {
        updates.push(`${key} = ?`);
        params.push(updateData[key]);
      }
    });

    if (updates.length === 0) {
      return this.getUserById(userId);
    }

    params.push(userId);
    const query = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    
    await executeQuery(query, params);
    return this.getUserById(userId);
  }

  /**
   * Update user password
   * @param {number} userId - User ID
   * @param {string} newPassword - New password
   * @returns {Promise<boolean>} Update success
   */
  static async updatePassword(userId, newPassword) {
    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(newPassword, saltRounds);

    const query = 'UPDATE users SET password_hash = ? WHERE id = ?';
    const result = await executeQuery(query, [passwordHash, userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get all users (admin only)
   * @param {number} limit - Limit results
   * @param {number} offset - Offset for pagination
   * @returns {Promise<Array>} List of users
   */
  static async getAllUsers(limit = 50, offset = 0) {
    const query = `
      SELECT id, email, first_name, last_name, phone, date_of_birth, 
             risk_appetite, is_admin, is_verified, created_at
      FROM users 
      ORDER BY created_at DESC 
      LIMIT ? OFFSET ?
    `;
    
    return executeQuery(query, [limit, offset]);
  }

  /**
   * Delete user (admin only)
   * @param {number} userId - User ID
   * @returns {Promise<boolean>} Delete success
   */
  static async deleteUser(userId) {
    const query = 'DELETE FROM users WHERE id = ? AND is_admin = FALSE';
    const result = await executeQuery(query, [userId]);
    return result.affectedRows > 0;
  }

  /**
   * Get user statistics
   * @param {number} userId - User ID
   * @returns {Promise<Object>} User statistics
   */
  static async getUserStats(userId) {
    const query = `
      SELECT 
        COUNT(i.id) as total_investments,
        COALESCE(SUM(i.amount), 0) as total_invested,
        COALESCE(SUM(i.current_value), 0) as current_portfolio_value,
        COALESCE(AVG(i.amount), 0) as average_investment
      FROM users u
      LEFT JOIN investments i ON u.id = i.user_id AND i.status = 'active'
      WHERE u.id = ?
    `;
    
    const result = await executeQuery(query, [userId]);
    return result[0] || {
      total_investments: 0,
      total_invested: 0,
      current_portfolio_value: 0,
      average_investment: 0
    };
  }

  /**
   * Check if email exists
   * @param {string} email - Email to check
   * @returns {Promise<boolean>} Email exists
   */
  static async emailExists(email) {
    const query = 'SELECT id FROM users WHERE email = ?';
    const result = await executeQuery(query, [email]);
    return result.length > 0;
  }

  /**
   * Get users by risk appetite
   * @param {string} riskAppetite - Risk appetite
   * @returns {Promise<Array>} Users with specified risk appetite
   */
  static async getUsersByRiskAppetite(riskAppetite) {
    const query = `
      SELECT id, email, first_name, last_name, risk_appetite, created_at
      FROM users 
      WHERE risk_appetite = ? AND is_verified = TRUE
      ORDER BY created_at DESC
    `;
    
    return executeQuery(query, [riskAppetite]);
  }
}

module.exports = UserModel;
