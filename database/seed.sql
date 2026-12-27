USE medical_prescription_system;

-- Varsayılan ilaç kayıtlarını oluşturur.
INSERT INTO medicines (name, unit, stock_quantity) VALUES
('Demo Medicine 1', 'box', 1),
('Demo Medicine 2', 'bottle', 8),
('Demo Medicine 3', 'tablet', 25)
ON DUPLICATE KEY UPDATE name = medicines.name;

-- Varsayılan düşük stok sınırını oluşturur.
INSERT INTO settings (setting_key, setting_value)
VALUES ('low_stock_threshold', 10)
ON DUPLICATE KEY UPDATE setting_key = 'low_stock_threshold';

-- Demo ortamı için varsayılan yönetici hesabını oluşturur.
INSERT INTO users (name, email, password_hash, role, is_active)
VALUES (
    'System Admin',
    'admin@test.com',
    '$2b$10$8twWn1rY/srfmfKBu0QJcOtRMjoJdF9KAHIeQWJojoCpnClsc9iom',
    'admin',
    TRUE
)
ON DUPLICATE KEY UPDATE email = 'admin@test.com';