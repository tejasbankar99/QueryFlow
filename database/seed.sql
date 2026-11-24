-- QueryFlow Seed Data
USE queryflow_db;

INSERT INTO sla_policies (priority, response_time_minutes, resolution_time_minutes) VALUES
('LOW', 240, 2880),
('MEDIUM', 120, 1440),
('HIGH', 30, 480),
('URGENT', 15, 120)
ON DUPLICATE KEY UPDATE
    response_time_minutes = VALUES(response_time_minutes),
    resolution_time_minutes = VALUES(resolution_time_minutes);

-- Note: Spring Boot DataInitializer also ensures these demo accounts exist with BCrypt("password123")
-- Demo credentials:
-- Admin:    admin@queryflow.io / password123
-- Agent 1:  agent1@queryflow.io / password123
-- Agent 2:  agent2@queryflow.io / password123
-- Customer: customer@queryflow.io / password123
