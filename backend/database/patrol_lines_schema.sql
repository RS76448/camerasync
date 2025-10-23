-- Create the database if it doesn't exist
CREATE DATABASE IF NOT EXISTS patrol_module;

-- Use the database
USE patrol_module;

-- Drop the table if it already exists to ensure a clean start
DROP TABLE IF EXISTS patrol_lines;

-- Create the patrol_lines table to store lines as JSON
CREATE TABLE patrol_lines (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patrol_id INT NOT NULL,
    lines_data JSON NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patrol_id) REFERENCES patrols(id) ON DELETE CASCADE,
    UNIQUE KEY unique_patrol_lines (patrol_id)
);
