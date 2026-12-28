/**
 * Model Tests
 * Comprehensive test suite for database models
 */

const UserModel = require('../models/userModel');
const ProductModel = require('../models/productModel');
const InvestmentModel = require('../models/investmentModel');
const { executeQuery } = require('../config/db');
const bcrypt = require('bcryptjs');

describe('Database Models', () => {
  let testUserId;
  let testProductId;
  let testInvestmentId;

  afterEach(async () => {
    // Clean up test data after each test
    if (testInvestmentId) {
      await executeQuery('DELETE FROM investments WHERE id = ?', [testInvestmentId]);
      testInvestmentId = null;
    }
    if (testProductId) {
      await executeQuery('DELETE FROM investment_products WHERE id = ?', [testProductId]);
      testProductId = null;
    }
    if (testUserId) {
      await executeQuery('DELETE FROM users WHERE id = ?', [testUserId]);
      testUserId = null;
    }
  });

  describe('UserModel', () => {
    describe('createUser', () => {
      it('should create a new user successfully', async () => {
        const userData = {
          email: 'test@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User',
          phone: '+1234567890',
          dateOfBirth: '1990-01-01',
          riskAppetite: 'moderate'
        };

        const user = await UserModel.createUser(userData);
        testUserId = user.id;

        expect(user).toBeDefined();
        expect(user.email).toBe(userData.email);
        expect(user.first_name).toBe(userData.firstName);
        expect(user.last_name).toBe(userData.lastName);
        expect(user.phone).toBe(userData.phone);
        expect(user.risk_appetite).toBe(userData.riskAppetite);
        expect(user.is_verified).toBe(false);
        expect(user.is_admin).toBe(false);
      });

      it('should hash password correctly', async () => {
        const userData = {
          email: 'test2@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const user = await UserModel.createUser(userData);
        testUserId = user.id;

        // Verify password is hashed
        const dbUser = await executeQuery('SELECT password_hash FROM users WHERE id = ?', [user.id]);
        expect(dbUser[0].password_hash).not.toBe(userData.password);
        expect(dbUser[0].password_hash).toMatch(/^\$2[ab]\$/);
      });

      it('should generate verification token', async () => {
        const userData = {
          email: 'test3@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const user = await UserModel.createUser(userData);
        testUserId = user.id;

        const dbUser = await executeQuery('SELECT verification_token FROM users WHERE id = ?', [user.id]);
        expect(dbUser[0].verification_token).toBeDefined();
        expect(dbUser[0].verification_token).toHaveLength(64); // 32 bytes = 64 hex chars
      });
    });

    describe('getUserByEmail', () => {
      it('should get user by email successfully', async () => {
        const userData = {
          email: 'test4@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const createdUser = await UserModel.createUser(userData);
        testUserId = createdUser.id;

        const user = await UserModel.getUserByEmail(userData.email);
        expect(user).toBeDefined();
        expect(user.email).toBe(userData.email);
        expect(user.password_hash).toBeDefined();
      });

      it('should return null for non-existent email', async () => {
        const user = await UserModel.getUserByEmail('nonexistent@example.com');
        expect(user).toBeNull();
      });
    });

    describe('getUserById', () => {
      it('should get user by ID successfully', async () => {
        const userData = {
          email: 'test5@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const createdUser = await UserModel.createUser(userData);
        testUserId = createdUser.id;

        const user = await UserModel.getUserById(createdUser.id);
        expect(user).toBeDefined();
        expect(user.id).toBe(createdUser.id);
        expect(user.email).toBe(userData.email);
        expect(user.password_hash).toBeUndefined(); // Should not include password hash
      });
    });

    describe('verifyPassword', () => {
      it('should verify correct password', async () => {
        const password = 'TestPassword123!';
        const hashedPassword = await bcrypt.hash(password, 12);

        const isValid = await UserModel.verifyPassword(password, hashedPassword);
        expect(isValid).toBe(true);
      });

      it('should reject incorrect password', async () => {
        const password = 'TestPassword123!';
        const hashedPassword = await bcrypt.hash(password, 12);

        const isValid = await UserModel.verifyPassword('WrongPassword', hashedPassword);
        expect(isValid).toBe(false);
      });
    });

    describe('verifyUser', () => {
      it('should verify user successfully', async () => {
        const userData = {
          email: 'test6@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const createdUser = await UserModel.createUser(userData);
        testUserId = createdUser.id;

        const dbUser = await executeQuery('SELECT verification_token FROM users WHERE id = ?', [createdUser.id]);
        const token = dbUser[0].verification_token;

        const success = await UserModel.verifyUser(token);
        expect(success).toBe(true);

        const verifiedUser = await UserModel.getUserById(createdUser.id);
        expect(verifiedUser.is_verified).toBe(true);
      });

      it('should fail for invalid token', async () => {
        const success = await UserModel.verifyUser('invalid-token');
        expect(success).toBe(false);
      });
    });

    describe('updateUser', () => {
      it('should update user profile successfully', async () => {
        const userData = {
          email: 'test7@example.com',
          password: 'TestPassword123!',
          firstName: 'Test',
          lastName: 'User'
        };

        const createdUser = await UserModel.createUser(userData);
        testUserId = createdUser.id;

        const updateData = {
          first_name: 'Updated',
          last_name: 'Name',
          phone: '+9876543210',
          risk_appetite: 'aggressive'
        };

        const updatedUser = await UserModel.updateUser(createdUser.id, updateData);
        expect(updatedUser.first_name).toBe('Updated');
        expect(updatedUser.last_name).toBe('Name');
        expect(updatedUser.phone).toBe('+9876543210');
        expect(updatedUser.risk_appetite).toBe('aggressive');
      });
    });
  });

  describe('ProductModel', () => {
    describe('createProduct', () => {
      it('should create a new product successfully', async () => {
        const productData = {
          name: 'Test Product',
          description: 'Test Description',
          category: 'stocks',
          riskLevel: 'medium',
          expectedReturn: 8.5,
          minimumInvestment: 100.00,
          maximumInvestment: 10000.00,
          currentPrice: 50.00,
          currency: 'USD',
          createdBy: 1
        };

        const product = await ProductModel.createProduct(productData);
        testProductId = product.id;

        expect(product).toBeDefined();
        expect(product.name).toBe(productData.name);
        expect(product.description).toBe(productData.description);
        expect(product.category).toBe(productData.category);
        expect(product.risk_level).toBe(productData.riskLevel);
        expect(product.expected_return).toBe(productData.expectedReturn);
        expect(product.minimum_investment).toBe(productData.minimumInvestment);
        expect(product.maximum_investment).toBe(productData.maximumInvestment);
        expect(product.current_price).toBe(productData.currentPrice);
        expect(product.currency).toBe(productData.currency);
        expect(product.is_active).toBe(true);
      });
    });

    describe('getProductById', () => {
      it('should get product by ID successfully', async () => {
        const productData = {
          name: 'Test Product 2',
          description: 'Test Description 2',
          category: 'bonds',
          riskLevel: 'low',
          expectedReturn: 4.0,
          minimumInvestment: 500.00,
          currentPrice: 100.00,
          createdBy: 1
        };

        const createdProduct = await ProductModel.createProduct(productData);
        testProductId = createdProduct.id;

        const product = await ProductModel.getProductById(createdProduct.id);
        expect(product).toBeDefined();
        expect(product.id).toBe(createdProduct.id);
        expect(product.name).toBe(productData.name);
      });

      it('should return null for non-existent product', async () => {
        const product = await ProductModel.getProductById(99999);
        expect(product).toBeNull();
      });
    });

    describe('getAllProducts', () => {
      it('should get all products with pagination', async () => {
        const result = await ProductModel.getAllProducts({
          page: 1,
          limit: 10
        });

        expect(result).toBeDefined();
        expect(result.products).toBeInstanceOf(Array);
        expect(result.pagination).toBeDefined();
        expect(result.pagination.page).toBe(1);
        expect(result.pagination.limit).toBe(10);
      });

      it('should filter products by category', async () => {
        const result = await ProductModel.getAllProducts({
          category: 'stocks',
          page: 1,
          limit: 10
        });

        expect(result).toBeDefined();
        expect(result.products.every(product => product.category === 'stocks')).toBe(true);
      });

      it('should filter products by risk level', async () => {
        const result = await ProductModel.getAllProducts({
          riskLevel: 'low',
          page: 1,
          limit: 10
        });

        expect(result).toBeDefined();
        expect(result.products.every(product => product.risk_level === 'low')).toBe(true);
      });
    });

    describe('searchProducts', () => {
      it('should search products by name', async () => {
        const products = await ProductModel.searchProducts('test', 10);
        expect(products).toBeInstanceOf(Array);
      });
    });

    describe('updateProduct', () => {
      it('should update product successfully', async () => {
        const productData = {
          name: 'Test Product 3',
          description: 'Test Description 3',
          category: 'etfs',
          riskLevel: 'medium',
          expectedReturn: 7.0,
          minimumInvestment: 200.00,
          currentPrice: 75.00,
          createdBy: 1
        };

        const createdProduct = await ProductModel.createProduct(productData);
        testProductId = createdProduct.id;

        const updateData = {
          name: 'Updated Product',
          expected_return: 8.0,
          current_price: 80.00
        };

        const updatedProduct = await ProductModel.updateProduct(createdProduct.id, updateData);
        expect(updatedProduct.name).toBe('Updated Product');
        expect(updatedProduct.expected_return).toBe(8.0);
        expect(updatedProduct.current_price).toBe(80.00);
      });
    });

    describe('deleteProduct', () => {
      it('should soft delete product successfully', async () => {
        const productData = {
          name: 'Test Product 4',
          description: 'Test Description 4',
          category: 'mutual_funds',
          riskLevel: 'high',
          expectedReturn: 12.0,
          minimumInvestment: 1000.00,
          currentPrice: 25.00,
          createdBy: 1
        };

        const createdProduct = await ProductModel.createProduct(productData);
        testProductId = createdProduct.id;

        const success = await ProductModel.deleteProduct(createdProduct.id);
        expect(success).toBe(true);

        const deletedProduct = await ProductModel.getProductById(createdProduct.id);
        expect(deletedProduct).toBeNull(); // Should not find soft-deleted product
      });
    });
  });

  describe('InvestmentModel', () => {
    beforeEach(async () => {
      // Create test user and product for investment tests
      const userData = {
        email: 'investor@example.com',
        password: 'TestPassword123!',
        firstName: 'Investor',
        lastName: 'User'
      };
      const user = await UserModel.createUser(userData);
      testUserId = user.id;

      const productData = {
        name: 'Investment Product',
        description: 'Product for investment testing',
        category: 'stocks',
        riskLevel: 'medium',
        expectedReturn: 8.0,
        minimumInvestment: 100.00,
        currentPrice: 50.00,
        createdBy: 1
      };
      const product = await ProductModel.createProduct(productData);
      testProductId = product.id;
    });

    describe('createInvestment', () => {
      it('should create investment successfully', async () => {
        const investmentData = {
          userId: testUserId,
          productId: testProductId,
          amount: 500.00,
          purchasePrice: 50.00
        };

        const investment = await InvestmentModel.createInvestment(investmentData);
        testInvestmentId = investment.id;

        expect(investment).toBeDefined();
        expect(investment.user_id).toBe(testUserId);
        expect(investment.product_id).toBe(testProductId);
        expect(investment.amount).toBe(500.00);
        expect(investment.units).toBe(10.00); // 500 / 50
        expect(investment.purchase_price).toBe(50.00);
        expect(investment.current_value).toBe(500.00); // Initially same as amount
        expect(investment.status).toBe('active');
      });
    });

    describe('getUserInvestments', () => {
      it('should get user investments successfully', async () => {
        const investmentData = {
          userId: testUserId,
          productId: testProductId,
          amount: 300.00,
          purchasePrice: 50.00
        };

        const createdInvestment = await InvestmentModel.createInvestment(investmentData);
        testInvestmentId = createdInvestment.id;

        const result = await InvestmentModel.getUserInvestments(testUserId, {
          page: 1,
          limit: 10
        });

        expect(result).toBeDefined();
        expect(result.investments).toBeInstanceOf(Array);
        expect(result.investments.length).toBeGreaterThan(0);
        expect(result.pagination).toBeDefined();
      });
    });

    describe('getPortfolioSummary', () => {
      it('should get portfolio summary successfully', async () => {
        const investmentData = {
          userId: testUserId,
          productId: testProductId,
          amount: 1000.00,
          purchasePrice: 50.00
        };

        const createdInvestment = await InvestmentModel.createInvestment(investmentData);
        testInvestmentId = createdInvestment.id;

        const summary = await InvestmentModel.getPortfolioSummary(testUserId);
        expect(summary).toBeDefined();
        expect(summary.total_investments).toBe(1);
        expect(summary.total_invested).toBe(1000.00);
        expect(summary.current_value).toBe(1000.00);
        expect(summary.total_gain_loss).toBe(0.00);
        expect(summary.overall_return_percentage).toBe(0.00);
      });
    });

    describe('validateInvestment', () => {
      it('should validate investment successfully', async () => {
        const validation = await InvestmentModel.validateInvestment(
          testUserId,
          testProductId,
          200.00
        );

        expect(validation.valid).toBe(true);
        expect(validation.product).toBeDefined();
        expect(validation.totalInvested).toBe(0); // No existing investments
      });

      it('should fail validation for amount below minimum', async () => {
        const validation = await InvestmentModel.validateInvestment(
          testUserId,
          testProductId,
          50.00
        );

        expect(validation.valid).toBe(false);
        expect(validation.reason).toContain('Minimum investment');
      });

      it('should fail validation for non-existent product', async () => {
        const validation = await InvestmentModel.validateInvestment(
          testUserId,
          99999,
          200.00
        );

        expect(validation.valid).toBe(false);
        expect(validation.reason).toContain('Product not found');
      });
    });

    describe('updateCurrentValue', () => {
      it('should update investment current value successfully', async () => {
        const investmentData = {
          userId: testUserId,
          productId: testProductId,
          amount: 500.00,
          purchasePrice: 50.00
        };

        const createdInvestment = await InvestmentModel.createInvestment(investmentData);
        testInvestmentId = createdInvestment.id;

        const success = await InvestmentModel.updateCurrentValue(createdInvestment.id, 600.00);
        expect(success).toBe(true);

        const updatedInvestment = await InvestmentModel.getInvestmentById(createdInvestment.id);
        expect(updatedInvestment.current_value).toBe(600.00);
      });
    });

    describe('sellInvestment', () => {
      it('should sell investment successfully', async () => {
        const investmentData = {
          userId: testUserId,
          productId: testProductId,
          amount: 500.00,
          purchasePrice: 50.00
        };

        const createdInvestment = await InvestmentModel.createInvestment(investmentData);
        testInvestmentId = createdInvestment.id;

        await executeQuery('UPDATE investment_products SET current_price = 55 WHERE id = ?', [testProductId]);
        const result = await InvestmentModel.sellInvestment(createdInvestment.id);
        expect(result).toBeDefined();
        expect(result.sellValue).toBe(550.00); // 10 units * 55
        expect(result.gainLoss).toBe(50.00); // 550 - 500
        expect(result.gainLossPercentage).toBe(10.00); // (50/500) * 100

        const soldInvestment = await InvestmentModel.getInvestmentById(createdInvestment.id);
        expect(soldInvestment.status).toBe('sold');
        expect(soldInvestment.sold_date).toBeDefined();
      });
    });
  });
});
