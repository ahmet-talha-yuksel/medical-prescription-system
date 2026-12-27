USE medical_prescription_system;

INSERT INTO medicines (name,unit, stock_quantity) VALUES
('Demo Medicine 1', 'box', 1),
('Demo Medicine 2', 'bottle', 8),
('Demo Medicine 3', 'tablet', 25);

-- Varsayılan düşük stok sınırını oluşturur.
INSERT INTO settings (setting_key, setting_value)
VALUES ('low_stock_threshold', 10)
ON DUPLICATE KEY UPDATE setting_key = 'low_stock_threshold';