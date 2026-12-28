/**
 * Test Setup
 * Global test configuration and setup
 */

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '3306';
process.env.DB_NAME = `mini_investment_platform_test_${process.env.JEST_WORKER_ID}`;
process.env.DB_USER = 'investment_user';
process.env.DB_PASSWORD = 'investment_password';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { initializeDatabase, closeDatabase } = require('../config/db');

// Give each test file a fresh copy of the schema and seed data
const resetTestDatabase = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    allowPublicKeyRetrieval: true,
    multipleStatements: true
  });
  await connection.query(`CREATE DATABASE IF NOT EXISTS ${process.env.DB_NAME}; USE ${process.env.DB_NAME};`);
  const [tables] = await connection.query('SHOW TABLES');
  const drops = tables.map(row => `DROP TABLE \`${Object.values(row)[0]}\`;`).join('');
  const schema = fs.readFileSync(path.join(__dirname, '../../../mysql/init.sql'), 'utf8')
    .replace(/^(CREATE DATABASE|USE) .*$/gm, '');
  await connection.query(`SET FOREIGN_KEY_CHECKS = 0;${drops}SET FOREIGN_KEY_CHECKS = 1;${schema}`);
  await connection.end();
};

// Increase timeout for database operations
jest.setTimeout(30000);

// Global test utilities
global.testUtils = {
  // Generate test user data
  generateTestUser: (overrides = {}) => ({
    email: `test${Date.now()}@example.com`,
    password: 'TestPassword123!',
    firstName: 'Test',
    lastName: 'User',
    phone: '+12025550123',
    dateOfBirth: '1990-01-01',
    riskAppetite: 'moderate',
    ...overrides
  }),

  // Generate test product data
  generateTestProduct: (overrides = {}) => ({
    name: `Test Product ${Date.now()}`,
    description: 'A test product for unit testing',
    category: 'stocks',
    riskLevel: 'medium',
    expectedReturn: 8.5,
    minimumInvestment: 1000,
    maximumInvestment: 100000,
    currentPrice: 50.00,
    currency: 'USD',
    ...overrides
  }),

  // Generate test investment data
  generateTestInvestment: (overrides = {}) => ({
    productId: 1,
    amount: 5000,
    ...overrides
  }),

  // Wait for async operations
  wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),

  // Clean up test data
  cleanup: async () => {
    // This would be implemented to clean up test data
    // For now, we rely on individual test cleanup
  }
};

// Mock external services
jest.mock('../services/aiService', () => ({
  analyzePasswordStrength: jest.requireActual('../services/aiService').analyzePasswordStrength,
  generateProductDescription: jest.fn().mockResolvedValue('AI generated product description'),
  generateProductRecommendations: jest.fn().mockResolvedValue([
    {
      productId: 1,
      reason: 'Matches your risk profile',
      riskAssessment: 'medium',
      benefits: 'Expected return of 8.5%'
    }
  ]),
  generatePortfolioInsights: jest.fn().mockResolvedValue({
    performance: {
      totalReturn: 500,
      returnPercentage: 10.5,
      status: 'positive'
    },
    riskAnalysis: 'Portfolio is well diversified',
    diversification: 'Good mix of asset classes',
    recommendations: ['Consider adding more bonds'],
    marketOutlook: 'Market conditions are favorable'
  }),
  generateErrorSummary: jest.fn().mockResolvedValue({
    commonErrors: ['404 Not Found', '500 Internal Server Error'],
    frequency: { 404: 10, 500: 5 },
    rootCauses: ['Invalid endpoints', 'Database connection issues'],
    fixes: ['Update API documentation', 'Improve error handling'],
    prevention: ['Add input validation', 'Monitor system health']
  })
}));

// Mock email service
jest.mock('nodemailer', () => ({
  createTransport: jest.fn().mockReturnValue({
    sendMail: jest.fn().mockResolvedValue({ messageId: 'test-message-id' })
  })
}));

// Console log suppression for tests
const originalConsoleLog = console.log;
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(async () => {
  console.log = jest.fn();
  console.error = jest.fn();
  console.warn = jest.fn();
  await resetTestDatabase();
  await initializeDatabase();
});

afterAll(async () => {
  await closeDatabase();
  console.log = originalConsoleLog;
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
});
