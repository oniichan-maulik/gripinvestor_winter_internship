-- Lets the backend tests create their own databases, one per Jest worker
CREATE USER IF NOT EXISTS 'investment_user'@'%' IDENTIFIED BY 'investment_password';
GRANT ALL PRIVILEGES ON mini_investment_platform.* TO 'investment_user'@'%';
GRANT ALL PRIVILEGES ON `mini\_investment\_platform\_test%`.* TO 'investment_user'@'%';
