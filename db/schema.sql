    -- Create Database if not exists
CREATE DATABASE IF NOT EXISTS smart_expense_tracker;
USE smart_expense_tracker;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    monthly_income DECIMAL(10, 2) NOT NULL DEFAULT 100000.0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Expenses Table
CREATE TABLE IF NOT EXISTS expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    description VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Budgets Table
CREATE TABLE IF NOT EXISTS budgets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    category VARCHAR(50) NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    UNIQUE KEY unique_user_category_period (user_id, category, start_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- AI Insights Table
CREATE TABLE IF NOT EXISTS ai_insights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'forecast', 'anomaly', 'suggestion'
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial test user (password: 'demo1234' hashed with pbkdf2_sha256)
INSERT INTO users (id, username, email, password_hash)
VALUES (1, 'demo_user', 'demo@example.com', '$pbkdf2-sha256$29000$eA/BWCsFQKj1fi9FCAEg5A$nL3HyRinITi.1J/TkBrODBtE5ZpE16sejaV4pLiacNs')
ON DUPLICATE KEY UPDATE password_hash=VALUES(password_hash);

-- Seed sample expenses for demo_user to train/test the AI classifier
INSERT INTO expenses (user_id, amount, description, category, date) VALUES
(1, 4.50, 'Starbucks Coffee', 'Food & Dining', '2026-06-01'),
(1, 12.80, 'McDonalds Lunch', 'Food & Dining', '2026-06-02'),
(1, 45.00, 'Whole Foods Grocery', 'Food & Dining', '2026-06-03'),
(1, 3.20, 'Dunkin Donuts', 'Food & Dining', '2026-06-04'),
(1, 75.20, 'Walmart Grocery Run', 'Food & Dining', '2026-06-05'),
(1, 15.00, 'Subway Sandwich', 'Food & Dining', '2026-06-06'),
(1, 8.50, 'Burger King Meal', 'Food & Dining', '2026-06-07'),
(1, 14.50, 'Uber Ride Home', 'Transportation', '2026-06-01'),
(1, 35.00, 'Gas station fuel fill-up', 'Transportation', '2026-06-03'),
(1, 12.00, 'Lyft Ride to office', 'Transportation', '2026-06-05'),
(1, 2.75, 'Subway Metro Ticket', 'Transportation', '2026-06-06'),
(1, 42.00, 'Chevron Gas', 'Transportation', '2026-06-10'),
(1, 15.99, 'Netflix Subscription', 'Entertainment', '2026-06-01'),
(1, 14.99, 'Spotify Premium Monthly', 'Entertainment', '2026-06-02'),
(1, 60.00, 'AMC Movie Tickets and Snacks', 'Entertainment', '2026-06-08'),
(1, 8.00, 'Steam Game Sale purchase', 'Entertainment', '2026-06-12'),
(1, 29.99, 'Gym Membership Fee', 'Health & Fitness', '2026-06-01'),
(1, 12.50, 'Pharmacy allergy medicine', 'Health & Fitness', '2026-06-04'),
(1, 85.00, 'New running shoes Nike', 'Shopping', '2026-06-04'),
(1, 45.00, 'Amazon Book Order', 'Shopping', '2026-06-07'),
(1, 120.00, 'Zara Jacket clothing', 'Shopping', '2026-06-11'),
(1, 1200.00, 'Apartment Monthly Rent', 'Rent & Housing', '2026-06-01'),
(1, 85.40, 'Electric Utility Bill PGE', 'Utilities', '2026-06-02'),
(1, 45.00, 'Water utility bill', 'Utilities', '2026-06-03'),
(1, 79.99, 'Comcast Internet Broadband', 'Utilities', '2026-06-05');

-- Seed sample budgets for demo_user
INSERT INTO budgets (user_id, category, amount, start_date, end_date) VALUES
(1, 'Food & Dining', 400.00, '2026-06-01', '2026-06-30'),
(1, 'Transportation', 200.00, '2026-06-01', '2026-06-30'),
(1, 'Entertainment', 150.00, '2026-06-01', '2026-06-30'),
(1, 'Shopping', 300.00, '2026-06-01', '2026-06-30'),
(1, 'Utilities', 250.00, '2026-06-01', '2026-06-30'),
(1, 'Rent & Housing', 1200.00, '2026-06-01', '2026-06-30')
ON DUPLICATE KEY UPDATE amount=VALUES(amount);
