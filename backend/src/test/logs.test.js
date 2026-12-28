/**
 * Log Controller Tests
 * Comprehensive test suite for transaction logging and AI analysis
 */

const request = require('supertest');
const app = require('../app');
const { executeQuery } = require('../config/db');
const jwt = require('jsonwebtoken');

describe('Log Controller', () => {
  let authToken;
  let adminToken;
  let userId;
  let adminId;

  beforeAll(async () => {
    // Create test user
    const userQuery = `
      INSERT INTO users (email, password_hash, first_name, last_name, is_verified, risk_appetite)
      VALUES ('testuser@example.com', '$2b$10$test', 'Test', 'User', TRUE, 'moderate')
    `;
    const userResult = await executeQuery(userQuery);
    userId = userResult.insertId;

    // Create test admin
    const adminQuery = `
      INSERT INTO users (email, password_hash, first_name, last_name, is_admin, is_verified, risk_appetite)
      VALUES ('testadmin@example.com', '$2b$10$test', 'Admin', 'User', TRUE, TRUE, 'moderate')
    `;
    const adminResult = await executeQuery(adminQuery);
    adminId = adminResult.insertId;

    // Generate tokens
    authToken = jwt.sign(
      { userId, email: 'testuser@example.com', isAdmin: false },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    adminToken = jwt.sign(
      { userId: adminId, email: 'testadmin@example.com', isAdmin: true },
      process.env.JWT_SECRET || 'test-secret',
      { expiresIn: '1h' }
    );

    // Create some test transaction logs
    const logQuery = `
      INSERT INTO transaction_logs (user_id, email, method, endpoint, status_code, response_time_ms, ip_address, user_agent, error_message)
      VALUES 
        (?, 'testuser@example.com', 'GET', '/api/products', 200, 150, '127.0.0.1', 'test-agent', NULL),
        (?, 'testuser@example.com', 'POST', '/api/investments', 201, 200, '127.0.0.1', 'test-agent', NULL),
        (?, 'testuser@example.com', 'GET', '/api/investments', 200, 120, '127.0.0.1', 'test-agent', NULL),
        (?, 'testuser@example.com', 'POST', '/api/investments', 400, 50, '127.0.0.1', 'test-agent', 'Validation failed'),
        (?, 'testadmin@example.com', 'GET', '/api/logs/transactions', 200, 100, '127.0.0.1', 'test-agent', NULL)
    `;
    await executeQuery(logQuery, [userId, userId, userId, userId, adminId]);
  });

  afterAll(async () => {
    // Clean up test data
    await executeQuery('DELETE FROM transaction_logs WHERE user_id IN (?, ?)', [userId, adminId]);
    await executeQuery('DELETE FROM users WHERE id IN (?, ?)', [userId, adminId]);
  });

  describe('GET /api/logs/transactions', () => {
    it('should get transaction logs successfully', async () => {
      const response = await request(app)
        .get('/api/logs/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.logs).toBeInstanceOf(Array);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.logs.length).toBeGreaterThan(0);
    });

    it('should filter logs by method', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?method=GET')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.logs.every(log => log.method === 'GET')).toBe(true);
    });

    it('should filter logs by status code', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?statusCode=200')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.logs.every(log => log.status_code === 200)).toBe(true);
    });

    it('should paginate logs correctly', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?page=1&limit=2')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(2);
      expect(response.body.data.logs.length).toBeLessThanOrEqual(2);
    });

    it('should sort logs by created_at DESC by default', async () => {
      const response = await request(app)
        .get('/api/logs/transactions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      const logs = response.body.data.logs;
      if (logs.length > 1) {
        const firstDate = new Date(logs[0].created_at);
        const secondDate = new Date(logs[1].created_at);
        expect(firstDate.getTime()).toBeGreaterThanOrEqual(secondDate.getTime());
      }
    });

    it('should allow admin to see all logs', async () => {
      const response = await request(app)
        .get('/api/logs/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.logs).toBeInstanceOf(Array);
      // Admin should see logs from both users
      const userIds = [...new Set(response.body.data.logs.map(log => log.user_id))];
      expect(userIds.length).toBeGreaterThan(1);
    });
  });

  describe('GET /api/logs/errors', () => {
    it('should get error logs successfully', async () => {
      const response = await request(app)
        .get('/api/logs/errors')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.errorLogs).toBeInstanceOf(Array);
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should only return logs with error messages', async () => {
      const response = await request(app)
        .get('/api/logs/errors')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.errorLogs.every(log => log.error_message !== null)).toBe(true);
    });

    it('should filter error logs by status code', async () => {
      const response = await request(app)
        .get('/api/logs/errors?statusCode=400')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.errorLogs.every(log => log.status_code === 400)).toBe(true);
    });
  });

  describe('GET /api/logs/errors/summary', () => {
    it('should get AI error summary successfully', async () => {
      const response = await request(app)
        .get('/api/logs/errors/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.summary).toBeDefined();
      expect(response.body.data.frequencyStats).toBeDefined();
      expect(response.body.data.totalErrors).toBeDefined();
      expect(response.body.data.period).toBeDefined();
    });

    it('should handle no errors gracefully', async () => {
      // Create a new user with no error logs
      const newUserQuery = `
        INSERT INTO users (email, password_hash, first_name, last_name, is_verified, risk_appetite)
        VALUES ('newuser@example.com', '$2b$10$test', 'New', 'User', TRUE, 'moderate')
      `;
      const newUserResult = await executeQuery(newUserQuery);
      const newUserId = newUserResult.insertId;

      const newToken = jwt.sign(
        { userId: newUserId, email: 'newuser@example.com', isAdmin: false },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get('/api/logs/errors/summary')
        .set('Authorization', `Bearer ${newToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.totalErrors).toBe(0);

      // Clean up
      await executeQuery('DELETE FROM users WHERE id = ?', [newUserId]);
    });

    it('should filter by days parameter', async () => {
      const response = await request(app)
        .get('/api/logs/errors/summary?days=30')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.period).toBe('30 days');
    });
  });

  describe('GET /api/logs/api-stats', () => {
    it('should get API usage statistics successfully', async () => {
      const response = await request(app)
        .get('/api/logs/api-stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.endpointStats).toBeDefined();
      expect(response.body.data.methodStats).toBeDefined();
      expect(response.body.data.statusStats).toBeDefined();
      expect(response.body.data.dailyUsage).toBeDefined();
    });

    it('should filter by days parameter', async () => {
      const response = await request(app)
        .get('/api/logs/api-stats?days=7')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.period).toBe('7 days');
    });

    it('should show different stats for admin vs user', async () => {
      const userResponse = await request(app)
        .get('/api/logs/api-stats')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      const adminResponse = await request(app)
        .get('/api/logs/api-stats')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(userResponse.body.success).toBe(true);
      expect(adminResponse.body.success).toBe(true);
      
      // Admin should see more data (logs from all users)
      expect(adminResponse.body.data.endpointStats.length).toBeGreaterThanOrEqual(
        userResponse.body.data.endpointStats.length
      );
    });
  });

  describe('GET /api/logs/user-activity', () => {
    it('should get user activity logs successfully', async () => {
      const response = await request(app)
        .get('/api/logs/user-activity')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.activity).toBeInstanceOf(Array);
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should only show logs for the authenticated user', async () => {
      const response = await request(app)
        .get('/api/logs/user-activity')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      // All logs should belong to the authenticated user
      expect(response.body.data.activity.every(log => log.user_id === userId)).toBe(true);
    });

    it('should filter by date range', async () => {
      const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const endDate = new Date().toISOString();

      const response = await request(app)
        .get(`/api/logs/user-activity?startDate=${startDate}&endDate=${endDate}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
    });
  });

  describe('GET /api/logs/system-health', () => {
    it('should get system health metrics successfully', async () => {
      const response = await request(app)
        .get('/api/logs/system-health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.errorRate).toBeDefined();
      expect(response.body.data.responseTime).toBeDefined();
      expect(response.body.data.topErrors).toBeDefined();
      expect(response.body.data.period).toBeDefined();
    });

    it('should filter by hours parameter', async () => {
      const response = await request(app)
        .get('/api/logs/system-health?hours=12')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.period).toBe('12 hours');
    });

    it('should calculate error rate correctly', async () => {
      const response = await request(app)
        .get('/api/logs/system-health')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      const { errorRate } = response.body.data;
      expect(errorRate).toHaveProperty('error_count');
      expect(errorRate).toHaveProperty('total_requests');
      expect(errorRate).toHaveProperty('error_rate');
      expect(typeof errorRate.error_rate).toBe('number');
    });
  });

  describe('Authentication and Authorization', () => {
    it('should require authentication for all log endpoints', async () => {
      const endpoints = [
        '/api/logs/transactions',
        '/api/logs/errors',
        '/api/logs/errors/summary',
        '/api/logs/api-stats',
        '/api/logs/user-activity',
        '/api/logs/system-health'
      ];

      for (const endpoint of endpoints) {
        const response = await request(app)
          .get(endpoint)
          .expect(401);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Access token required');
      }
    });

    it('should reject invalid tokens', async () => {
      const response = await request(app)
        .get('/api/logs/transactions')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('Input Validation', () => {
    it('should validate page parameter', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?page=0')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate limit parameter', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?limit=200')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate status code parameter', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?statusCode=999')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate method parameter', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?method=INVALID')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });

    it('should validate date format', async () => {
      const response = await request(app)
        .get('/api/logs/transactions?startDate=invalid-date')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(400);

      expect(response.body.success).toBe(false);
    });
  });
});
