/**
 * Database Configuration
 * Handles MySQL connection setup and management
 */

const mysql = require('mysql2/promise');
const winston = require('winston');

// Configure logger
const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console(),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' })
  ]
});

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'investment_user',
  password: process.env.DB_PASSWORD || 'investment_password',
  database: process.env.DB_NAME || 'mini_investment_platform',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
  // Lets MySQL 8 logins work without TLS on a local network; production needs TLS instead
  allowPublicKeyRetrieval: process.env.NODE_ENV !== 'production',
  ...(process.env.DB_SSL === 'true' && { ssl: { minVersion: 'TLSv1.2' } }),
  // Return DECIMAL as numbers; as strings, amount comparisons and sums silently go wrong
  decimalNumbers: true,
  dateStrings: ['DATE'],
  timezone: 'Z',
  // Never expand objects from request bodies into SQL fragments
  stringifyObjects: true,
  typeCast: (field, next) => {
    if (field.type === 'TINY' && field.length === 1) {
      const value = field.string();
      return value === null ? null : value === '1';
    }
    return next();
  }
};

// Create connection pool
let pool;

/**
 * Initialize database connection pool
 */
const initializeDatabase = async () => {
  try {
    pool = mysql.createPool(dbConfig);
    // Keep NOW() in step with the UTC dates the driver sends
    pool.on('connection', (connection) => connection.query("SET time_zone = '+00:00'"));
    
    // Test the connection
    const connection = await pool.getConnection();
    logger.info('Database connected successfully');
    connection.release();
    
    return pool;
  } catch (error) {
    logger.error('Database connection failed:', error);
    throw error;
  }
};

/**
 * Get database connection pool
 */
const getPool = () => {
  if (!pool) {
    throw new Error('Database not initialized. Call initializeDatabase() first.');
  }
  return pool;
};

/**
 * Execute a query with parameters
 * @param {string} query - SQL query
 * @param {Array} params - Query parameters
 * @returns {Promise} Query result
 */
const executeQuery = async (query, params = []) => {
  try {
    // query(), not execute(): MySQL 8 rejects numeric LIMIT/OFFSET placeholders in prepared statements
    const [rows] = await pool.query(query, params);
    return rows;
  } catch (error) {
    logger.error('Database query error:', { query, error: error.message });
    throw error;
  }
};

/**
 * Execute a transaction
 * @param {Function} callback - Transaction callback function
 * @returns {Promise} Transaction result
 */
const executeTransaction = async (callback) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (error) {
    await connection.rollback();
    logger.error('Transaction failed:', error);
    throw error;
  } finally {
    connection.release();
  }
};

/**
 * Close database connection pool
 */
const closeDatabase = async () => {
  if (pool) {
    await pool.end();
    logger.info('Database connection closed');
  }
};

// Health check for database
const healthCheck = async () => {
  try {
    const [rows] = await pool.execute('SELECT 1 as health');
    return { status: 'healthy', database: 'connected' };
  } catch (error) {
    logger.error('Database health check failed:', error);
    return { status: 'unhealthy', database: 'disconnected', error: error.message };
  }
};

module.exports = {
  initializeDatabase,
  getPool,
  executeQuery,
  executeTransaction,
  closeDatabase,
  healthCheck,
  logger
};
