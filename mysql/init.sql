-- Mini Investment Platform Database Schema
-- Created for Grip Invest Winter Internship 2025

-- Create database if not exists
CREATE DATABASE IF NOT EXISTS mini_investment_platform;
USE mini_investment_platform;

-- Users table for authentication and user management
CREATE TABLE users (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    date_of_birth DATE,
    risk_appetite ENUM('conservative', 'moderate', 'aggressive') DEFAULT 'moderate',
    is_admin BOOLEAN DEFAULT FALSE,
    is_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    reset_token VARCHAR(255),
    reset_token_expires DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_verification_token (verification_token),
    INDEX idx_reset_token (reset_token)
);

-- Investment Products table
CREATE TABLE investment_products (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category ENUM('stocks', 'bonds', 'mutual_funds', 'etfs', 'real_estate', 'commodities') NOT NULL,
    risk_level ENUM('low', 'medium', 'high') NOT NULL,
    expected_return DECIMAL(5,2) NOT NULL, -- Expected annual return percentage
    minimum_investment DECIMAL(12,2) NOT NULL,
    maximum_investment DECIMAL(12,2),
    current_price DECIMAL(12,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    is_active BOOLEAN DEFAULT TRUE,
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_category (category),
    INDEX idx_risk_level (risk_level),
    INDEX idx_is_active (is_active)
);

-- Investments table for user investments
CREATE TABLE investments (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    product_id INT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    units DECIMAL(12,4) NOT NULL, -- Number of units purchased
    purchase_price DECIMAL(12,2) NOT NULL,
    current_value DECIMAL(12,2) DEFAULT 0,
    status ENUM('active', 'sold', 'pending') DEFAULT 'active',
    investment_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    sold_date TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES investment_products(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_product_id (product_id),
    INDEX idx_status (status),
    INDEX idx_investment_date (investment_date)
);

-- Transaction Logs table for API call logging
CREATE TABLE transaction_logs (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT,
    email VARCHAR(255),
    method VARCHAR(10) NOT NULL,
    endpoint VARCHAR(500) NOT NULL,
    status_code INT NOT NULL,
    request_body TEXT,
    response_body TEXT,
    response_time_ms INT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    error_message TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
    INDEX idx_user_id (user_id),
    INDEX idx_email (email),
    INDEX idx_method (method),
    INDEX idx_status_code (status_code),
    INDEX idx_created_at (created_at)
);

-- OTP table for password reset and verification
CREATE TABLE otps (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    otp_code VARCHAR(10) NOT NULL,
    type ENUM('verification', 'password_reset') NOT NULL,
    expires_at TIMESTAMP NOT NULL,
    is_used BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_email (email),
    INDEX idx_otp_code (otp_code),
    INDEX idx_expires_at (expires_at)
);

-- Portfolio snapshots for historical tracking
CREATE TABLE portfolio_snapshots (
    id INT PRIMARY KEY AUTO_INCREMENT,
    user_id INT NOT NULL,
    total_invested DECIMAL(12,2) NOT NULL,
    current_value DECIMAL(12,2) NOT NULL,
    total_return DECIMAL(12,2) NOT NULL,
    return_percentage DECIMAL(5,2) NOT NULL,
    snapshot_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_user_id (user_id),
    INDEX idx_snapshot_date (snapshot_date)
);

-- Insert seed data

-- Create admin user (password: admin123)
INSERT INTO users (email, password_hash, first_name, last_name, is_admin, is_verified, risk_appetite) VALUES
('admin@gripinvest.com', '$2b$10$rQZ8K9mN2pL1vX3yB6cD7eF8gH9iJ0kL1mN2oP3qR4sT5uV6wX7yZ8', 'Admin', 'User', TRUE, TRUE, 'moderate');

-- Create sample regular users (password: user123)
INSERT INTO users (email, password_hash, first_name, last_name, is_verified, risk_appetite) VALUES
('john.doe@example.com', '$2b$10$rQZ8K9mN2pL1vX3yB6cD7eF8gH9iJ0kL1mN2oP3qR4sT5uV6wX7yZ8', 'John', 'Doe', TRUE, 'conservative'),
('jane.smith@example.com', '$2b$10$rQZ8K9mN2pL1vX3yB6cD7eF8gH9iJ0kL1mN2oP3qR4sT5uV6wX7yZ8', 'Jane', 'Smith', TRUE, 'aggressive'),
('mike.wilson@example.com', '$2b$10$rQZ8K9mN2pL1vX3yB6cD7eF8gH9iJ0kL1mN2oP3qR4sT5uV6wX7yZ8', 'Mike', 'Wilson', TRUE, 'moderate');

-- Insert sample investment products
INSERT INTO investment_products (name, description, category, risk_level, expected_return, minimum_investment, maximum_investment, current_price, created_by) VALUES
('Tech Growth Fund', 'A diversified fund focusing on technology companies with high growth potential', 'mutual_funds', 'high', 12.50, 1000.00, 100000.00, 150.00, 1),
('Government Bonds', 'Low-risk government bonds with guaranteed returns', 'bonds', 'low', 4.20, 500.00, 50000.00, 100.00, 1),
('S&P 500 ETF', 'Exchange-traded fund tracking the S&P 500 index', 'etfs', 'medium', 8.75, 100.00, 200000.00, 450.00, 1),
('Real Estate REIT', 'Real Estate Investment Trust focusing on commercial properties', 'real_estate', 'medium', 7.30, 2000.00, 100000.00, 85.00, 1),
('Gold Commodity Fund', 'Fund investing in gold and precious metals', 'commodities', 'high', 6.80, 1000.00, 75000.00, 120.00, 1),
('Blue Chip Stocks', 'Portfolio of established, large-cap companies', 'stocks', 'medium', 9.25, 500.00, 150000.00, 250.00, 1);

-- Insert sample investments
INSERT INTO investments (user_id, product_id, amount, units, purchase_price, current_value, status) VALUES
(2, 1, 5000.00, 33.33, 150.00, 5250.00, 'active'),
(2, 2, 2000.00, 20.00, 100.00, 2084.00, 'active'),
(3, 3, 10000.00, 22.22, 450.00, 10875.00, 'active'),
(3, 4, 5000.00, 58.82, 85.00, 5000.00, 'active'),
(4, 1, 3000.00, 20.00, 150.00, 3150.00, 'active'),
(4, 6, 7500.00, 30.00, 250.00, 8193.75, 'active');

-- Insert sample transaction logs
INSERT INTO transaction_logs (user_id, email, method, endpoint, status_code, response_time_ms, ip_address) VALUES
(2, 'john.doe@example.com', 'POST', '/api/auth/login', 200, 150, '192.168.1.100'),
(2, 'john.doe@example.com', 'GET', '/api/products', 200, 75, '192.168.1.100'),
(2, 'john.doe@example.com', 'POST', '/api/investments', 201, 200, '192.168.1.100'),
(3, 'jane.smith@example.com', 'GET', '/api/investments/portfolio', 200, 120, '192.168.1.101'),
(4, 'mike.wilson@example.com', 'GET', '/api/logs', 200, 90, '192.168.1.102');

-- Insert sample portfolio snapshots
INSERT INTO portfolio_snapshots (user_id, total_invested, current_value, total_return, return_percentage, snapshot_date) VALUES
(2, 7000.00, 7334.00, 334.00, 4.77, CURDATE()),
(3, 15000.00, 15875.00, 875.00, 5.83, CURDATE()),
(4, 10500.00, 11343.75, 843.75, 8.04, CURDATE());

-- Create indexes for better performance
CREATE INDEX idx_investments_user_product ON investments(user_id, product_id);
CREATE INDEX idx_logs_user_date ON transaction_logs(user_id, created_at);
CREATE INDEX idx_products_category_risk ON investment_products(category, risk_level);
