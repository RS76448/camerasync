-- Create the cameras table
USE patrol_module;

-- Drop the table if it already exists to ensure a clean start
DROP TABLE IF EXISTS cameras;

-- Create the cameras table
CREATE TABLE cameras (
    id INT AUTO_INCREMENT PRIMARY KEY,
    patrol_id INT NOT NULL,
    name VARCHAR(255) NOT NULL,
    ip VARCHAR(45) NOT NULL,
    port INT NOT NULL DEFAULT 80,
    external_link TEXT,
    account VARCHAR(255),
    password VARCHAR(255),
    camera_type ENUM('360', 'normal', 'video') NOT NULL DEFAULT 'normal',
    is_360_stream BOOLEAN DEFAULT FALSE,
    live_stream BOOLEAN DEFAULT FALSE,
    position_x DECIMAL(5,2) DEFAULT NULL,
    position_y DECIMAL(5,2) DEFAULT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (patrol_id) REFERENCES patrols(id) ON DELETE CASCADE
);

-- Insert some sample data
INSERT INTO cameras (patrol_id, name, ip, port, external_link, account, password, camera_type, live_stream) VALUES
(7, 'Main Entrance Camera', '192.168.1.100', 80, 'http://192.168.1.100:80/stream', 'admin', 'password123', 'normal', true),
(7, 'Parking Lot 360', '192.168.1.101', 8080, 'http://192.168.1.101:8080/360', 'admin', 'password456', '360', false);
