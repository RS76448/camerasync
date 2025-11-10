-- Create database if not exists
CREATE DATABASE IF NOT EXISTS patrol_module;

-- Use the database
USE patrol_module;

-- Create patrols table
CREATE TABLE IF NOT EXISTS patrols (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  floor_image VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Insert sample data
INSERT INTO patrols (name, location, floor_image) VALUES
('Morning Patrol', 'North Sector', NULL),
('Evening Patrol', 'South Sector', NULL),
('Night Patrol', 'East Sector', NULL),
('Emergency Check', 'West Sector', NULL);

-- Display the data
SELECT * FROM patrols;

