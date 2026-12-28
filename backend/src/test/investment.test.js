/**
 * Investment Controller Tests
 * Comprehensive test suite for investment operations
 */

const request = require('supertest');
const app = require('../app');
const { executeQuery } = require('../config/db');
const jwt = require('jsonwebtoken');

describe('Investment Controller', () => {
  let authToken;
  let adminToken;
  let userId;
  let productId;
  let investmentId;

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
    const adminId = adminResult.insertId;

    // Create test product
    const productQuery = `
      INSERT INTO investment_products (name, description, category, risk_level, expected_return, minimum_investment, current_price, created_by)
      VALUES ('Test Product', 'Test Description', 'stocks', 'medium', 8.5, 100.00, 50.00, ?)
    `;
    const productResult = await executeQuery(productQuery, [adminId]);
    productId = productResult.insertId;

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
  });

  afterAll(async () => {
    // Clean up test data
    await executeQuery('DELETE FROM investments WHERE user_id = ?', [userId]);
    await executeQuery('DELETE FROM investment_products WHERE id = ?', [productId]);
    await executeQuery('DELETE FROM users WHERE id IN (?, ?)', [userId, userId + 1]);
  });

  describe('POST /api/investments', () => {
    it('should create a new investment successfully', async () => {
      const investmentData = {
        productId,
        amount: 500.00
      };

      const response = await request(app)
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.amount).toBe(500.00);
      expect(response.body.data.user_id).toBe(userId);
      expect(response.body.data.product_id).toBe(productId);

      investmentId = response.body.data.id;
    });

    it('should fail with invalid product ID', async () => {
      const investmentData = {
        productId: 99999,
        amount: 500.00
      };

      const response = await request(app)
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Product not found');
    });

    it('should fail with amount below minimum', async () => {
      const investmentData = {
        productId,
        amount: 50.00
      };

      const response = await request(app)
        .post('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .send(investmentData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Minimum investment');
    });

    it('should fail without authentication', async () => {
      const investmentData = {
        productId,
        amount: 500.00
      };

      const response = await request(app)
        .post('/api/investments')
        .send(investmentData)
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/investments', () => {
    it('should get user investments successfully', async () => {
      const response = await request(app)
        .get('/api/investments')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.investments).toBeInstanceOf(Array);
      expect(response.body.data.pagination).toBeDefined();
      expect(response.body.data.investments.length).toBeGreaterThan(0);
    });

    it('should filter investments by status', async () => {
      const response = await request(app)
        .get('/api/investments?status=active')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.investments.every(inv => inv.status === 'active')).toBe(true);
    });

    it('should paginate investments correctly', async () => {
      const response = await request(app)
        .get('/api/investments?page=1&limit=1')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(1);
    });
  });

  describe('GET /api/investments/portfolio/summary', () => {
    it('should get portfolio summary successfully', async () => {
      const response = await request(app)
        .get('/api/investments/portfolio/summary')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.summary).toBeDefined();
      expect(response.body.data.breakdown).toBeDefined();
      expect(response.body.data.performance).toBeDefined();
      expect(response.body.data.summary.total_investments).toBeGreaterThan(0);
    });
  });

  describe('GET /api/investments/portfolio/insights', () => {
    it('should get AI portfolio insights successfully', async () => {
      const response = await request(app)
        .get('/api/investments/portfolio/insights')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.insights).toBeDefined();
      expect(response.body.data.portfolioData).toBeDefined();
    });
  });

  describe('GET /api/investments/:id', () => {
    it('should get investment by ID successfully', async () => {
      const response = await request(app)
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(investmentId);
      expect(response.body.data.user_id).toBe(userId);
    });

    it('should fail to get investment of another user', async () => {
      // Create another user
      const otherUserQuery = `
        INSERT INTO users (email, password_hash, first_name, last_name, is_verified, risk_appetite)
        VALUES ('other@example.com', '$2b$10$test', 'Other', 'User', TRUE, 'moderate')
      `;
      const otherUserResult = await executeQuery(otherUserQuery);
      const otherUserId = otherUserResult.insertId;

      const otherToken = jwt.sign(
        { userId: otherUserId, email: 'other@example.com', isAdmin: false },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
      );

      const response = await request(app)
        .get(`/api/investments/${investmentId}`)
        .set('Authorization', `Bearer ${otherToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Access denied');

      // Clean up
      await executeQuery('DELETE FROM users WHERE id = ?', [otherUserId]);
    });
  });

  describe('POST /api/investments/:id/sell', () => {
    it('should sell at the product price, ignoring a price sent by the client', async () => {
      const [{ units, current_price: price }] = await executeQuery(
        'SELECT i.units, p.current_price FROM investments i JOIN investment_products p ON p.id = i.product_id WHERE i.id = ?',
        [investmentId]
      );
      const sellData = {
        sellPrice: 1000000
      };

      const response = await request(app)
        .post(`/api/investments/${investmentId}/sell`)
        .set('Authorization', `Bearer ${authToken}`)
        .send(sellData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.sellValue).toBeCloseTo(units * price, 2);
      expect(response.body.data.gainLoss).toBeDefined();
    });

    it('should fail to sell non-existent investment', async () => {
      const response = await request(app)
        .post('/api/investments/99999/sell')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
    });
  });

  describe('GET /api/investments/validate', () => {
    it('should validate investment successfully', async () => {
      const response = await request(app)
        .get(`/api/investments/validate?productId=${productId}&amount=200`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.valid).toBe(true);
    });

    it('should fail validation for amount below minimum', async () => {
      const response = await request(app)
        .get(`/api/investments/validate?productId=${productId}&amount=50`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.valid).toBe(false);
    });
  });

  describe('Admin Routes', () => {
    describe('GET /api/investments/product/:productId/stats', () => {
      it('should get product investment stats (admin only)', async () => {
        const response = await request(app)
          .get(`/api/investments/product/${productId}/stats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.stats).toBeDefined();
        expect(response.body.data.topInvestors).toBeDefined();
      });

      it('should fail for non-admin users', async () => {
        const response = await request(app)
          .get(`/api/investments/product/${productId}/stats`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(403);

        expect(response.body.success).toBe(false);
        expect(response.body.message).toContain('Admin privileges required');
      });
    });

    describe('PUT /api/investments/update-values', () => {
      it('should update investment values (admin only)', async () => {
        const updateData = {
          productId,
          newPrice: 60.00
        };

        const response = await request(app)
          .put('/api/investments/update-values')
          .set('Authorization', `Bearer ${adminToken}`)
          .send(updateData)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.newPrice).toBe(60.00);
      });

      it('should revalue holdings when an admin changes the product price', async () => {
        const created = await request(app)
          .post('/api/investments')
          .set('Authorization', `Bearer ${authToken}`)
          .send({ productId: String(productId), amount: '600' })
          .expect(201);
        expect(created.body.data.units).toBe(10);

        await request(app)
          .put(`/api/products/${productId}`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ currentPrice: 90 })
          .expect(200);

        const holding = await request(app)
          .get(`/api/investments/${created.body.data.id}`)
          .set('Authorization', `Bearer ${authToken}`)
          .expect(200);
        expect(holding.body.data.current_value).toBe(900);
      });
    });
  });
});
