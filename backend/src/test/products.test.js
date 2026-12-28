/**
 * Products Tests
 * Tests for investment product operations
 */

const request = require('supertest');
const app = require('../app');
const { executeQuery } = require('../config/db');
const ProductModel = require('../models/productModel');

describe('Products API', () => {
  let adminToken;
  let userToken;

  beforeEach(async () => {
    // Login as admin
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'admin@example.com',
        password: 'AdminPassword123!'
      });
    adminToken = adminLogin.body.data.token;

    // Create and login as regular user
    const userData = {
      email: 'producttest@example.com',
      password: 'TestPassword123!',
      firstName: 'Product',
      lastName: 'Test'
    };

    await request(app)
      .post('/api/auth/register')
      .send(userData);
    await executeQuery('UPDATE users SET is_verified = TRUE WHERE email = ?', [userData.email]);

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({
        email: userData.email,
        password: userData.password
      });
    userToken = userLogin.body.data.token;
  });

  describe('GET /api/products', () => {
    it('should get all products successfully', async () => {
      const response = await request(app)
        .get('/api/products')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products).toBeDefined();
      expect(response.body.data.pagination).toBeDefined();
    });

    it('should get products with pagination', async () => {
      const response = await request(app)
        .get('/api/products?page=1&limit=5')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products.length).toBeLessThanOrEqual(5);
      expect(response.body.data.pagination.page).toBe(1);
      expect(response.body.data.pagination.limit).toBe(5);
    });

    it('should filter products by category', async () => {
      const response = await request(app)
        .get('/api/products?category=stocks')
        .expect(200);

      expect(response.body.success).toBe(true);
      if (response.body.data.products.length > 0) {
        expect(response.body.data.products[0].category).toBe('stocks');
      }
    });

    it('should filter products by risk level', async () => {
      const response = await request(app)
        .get('/api/products?riskLevel=low')
        .expect(200);

      expect(response.body.success).toBe(true);
      if (response.body.data.products.length > 0) {
        expect(response.body.data.products[0].risk_level).toBe('low');
      }
    });

    it('should combine search with other filters', async () => {
      const response = await request(app)
        .get('/api/products?search=fund&riskLevel=low')
        .expect(200);

      expect(response.body.data.products.every(product => product.risk_level === 'low')).toBe(true);
    });

    it('should ignore an injected sort column', async () => {
      await request(app)
        .get('/api/products')
        .query({ sortBy: 'id, (SELECT SLEEP(5))', sortOrder: 'DESC, 1' })
        .expect(200);
    });

    it('should search products', async () => {
      const response = await request(app)
        .get('/api/products?search=tech')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.products).toBeDefined();
    });
  });

  describe('GET /api/products/:id', () => {
    it('should get product by ID successfully', async () => {
      const response = await request(app)
        .get('/api/products/1')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(1);
      expect(response.body.data.name).toBeDefined();
      expect(response.body.data.stats).toBeDefined();
      expect(response.body.data.performance).toBeDefined();
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .get('/api/products/999999')
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Product not found');
    });
  });

  describe('GET /api/products/categories', () => {
    it('should get all categories successfully', async () => {
      const response = await request(app)
        .get('/api/products/categories')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/products/risk-levels', () => {
    it('should get all risk levels successfully', async () => {
      const response = await request(app)
        .get('/api/products/risk-levels')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/products/popular', () => {
    it('should get popular products successfully', async () => {
      const response = await request(app)
        .get('/api/products/popular')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(Array.isArray(response.body.data)).toBe(true);
    });
  });

  describe('GET /api/products/recommendations/ai', () => {
    it('should get AI recommendations for authenticated user', async () => {
      const response = await request(app)
        .get('/api/products/recommendations/ai')
        .set('Authorization', `Bearer ${userToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.recommendations).toBeDefined();
      expect(response.body.data.userProfile).toBeDefined();
    });

    it('should fail without authentication', async () => {
      const response = await request(app)
        .get('/api/products/recommendations/ai')
        .expect(401);

      expect(response.body.success).toBe(false);
    });
  });

  describe('POST /api/products (Admin only)', () => {
    it('should create product successfully as admin', async () => {
      const productData = {
        name: 'Test Investment Product',
        description: 'A test product for unit testing',
        category: 'stocks',
        riskLevel: 'medium',
        expectedReturn: 8.5,
        minimumInvestment: 1000,
        maximumInvestment: 100000,
        currentPrice: 50.00
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(201);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(productData.name);
      expect(response.body.data.category).toBe(productData.category);
      expect(response.body.data.risk_level).toBe(productData.riskLevel);
    });

    it('should fail to create product without admin privileges', async () => {
      const productData = {
        name: 'Test Investment Product',
        description: 'A test product for unit testing',
        category: 'stocks',
        riskLevel: 'medium',
        expectedReturn: 8.5,
        minimumInvestment: 1000,
        currentPrice: 50.00
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${userToken}`)
        .send(productData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Admin privileges required');
    });

    it('should fail to create product with invalid data', async () => {
      const productData = {
        name: '', // Invalid: empty name
        category: 'invalid_category', // Invalid category
        riskLevel: 'invalid_risk', // Invalid risk level
        expectedReturn: -5, // Invalid: negative return
        minimumInvestment: -100, // Invalid: negative investment
        currentPrice: 0 // Invalid: zero price
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Validation failed');
    });
  });

  describe('PUT /api/products/:id (Admin only)', () => {
    let productId;

    beforeEach(async () => {
      // Create a test product
      const productData = {
        name: 'Update Test Product',
        description: 'A test product for update testing',
        category: 'bonds',
        riskLevel: 'low',
        expectedReturn: 4.0,
        minimumInvestment: 500,
        currentPrice: 25.00
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData);

      productId = response.body.data.id;
    });

    it('should update product successfully as admin', async () => {
      const updateData = {
        name: 'Updated Test Product',
        expectedReturn: 5.0,
        currentPrice: 30.00
      };

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.name).toBe(updateData.name);
      expect(response.body.data.expected_return).toBe(updateData.expectedReturn);
      expect(response.body.data.current_price).toBe(updateData.currentPrice);
    });

    it('should fail to update product without admin privileges', async () => {
      const updateData = {
        name: 'Updated Test Product'
      };

      const response = await request(app)
        .put(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send(updateData)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Admin privileges required');
    });

    it('should return 404 for non-existent product', async () => {
      const updateData = {
        name: 'Updated Test Product'
      };

      const response = await request(app)
        .put('/api/products/999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(updateData)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Product not found');
    });
  });

  describe('DELETE /api/products/:id (Admin only)', () => {
    let productId;

    beforeEach(async () => {
      // Create a test product
      const productData = {
        name: 'Delete Test Product',
        description: 'A test product for delete testing',
        category: 'etfs',
        riskLevel: 'medium',
        expectedReturn: 7.0,
        minimumInvestment: 200,
        currentPrice: 40.00
      };

      const response = await request(app)
        .post('/api/products')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData);

      productId = response.body.data.id;
    });

    it('should delete product successfully as admin', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.message).toContain('deleted successfully');
    });

    it('should fail to delete product without admin privileges', async () => {
      const response = await request(app)
        .delete(`/api/products/${productId}`)
        .set('Authorization', `Bearer ${userToken}`)
        .expect(403);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Admin privileges required');
    });

    it('should return 404 for non-existent product', async () => {
      const response = await request(app)
        .delete('/api/products/999999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('Product not found');
    });
  });

  describe('POST /api/products/generate-description (Admin only)', () => {
    it('should generate product description successfully', async () => {
      const productData = {
        name: 'AI Generated Product',
        category: 'mutual_funds',
        riskLevel: 'high',
        expectedReturn: 12.0,
        minimumInvestment: 5000
      };

      const response = await request(app)
        .post('/api/products/generate-description')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data.description).toBeDefined();
      expect(typeof response.body.data.description).toBe('string');
      expect(response.body.data.description.length).toBeGreaterThan(0);
    });

    it('should fail without required fields', async () => {
      const productData = {
        name: 'AI Generated Product'
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/products/generate-description')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(productData)
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('All fields are required');
    });
  });
});
