CREATE DATABASE IF NOT EXISTS medical_prescription_system
CHARACTER SET utf8mb4;

USE medical_prescription_system;

CREATE TABLE users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL, -- Şifreler güvenlik için database'e kaydedilirken hash edilecek.
    role ENUM('admin', 'doctor', 'pharmacist') NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE medicines (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(150) NOT NULL UNIQUE,
    unit VARCHAR(30) NOT NULL DEFAULT 'box',
    stock_quantity INT UNSIGNED NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE prescriptions (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT UNSIGNED NOT NULL,
    patient_reference VARCHAR(100) NOT NULL,
    status ENUM('draft', 'pending', 'approved', 'filled', 'cancelled')
        NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

    INDEX idx_prescriptions_doctor (doctor_id),

    CONSTRAINT fk_prescription_doctor
        FOREIGN KEY (doctor_id)
        REFERENCES users(id)
);

CREATE TABLE prescription_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    prescription_id INT UNSIGNED NOT NULL,
    medicine_id INT UNSIGNED NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    instructions TEXT,

    CONSTRAINT chk_item_quantity
        CHECK (quantity > 0),
    CONSTRAINT fk_item_medicine
        FOREIGN KEY (medicine_id)
        REFERENCES medicines(id),
        
    CONSTRAINT fk_item_prescription
        FOREIGN KEY (prescription_id)
        REFERENCES prescriptions(id)
        ON DELETE CASCADE
);

CREATE TABLE stock_movements (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    medicine_id INT UNSIGNED NOT NULL,
    prescription_id INT UNSIGNED NULL,
    user_id INT UNSIGNED NOT NULL,
    change_amount INT NOT NULL,
    reason ENUM('initial', 'adjustment', 'fulfillment') NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_movement_medicine
        FOREIGN KEY (medicine_id)
        REFERENCES medicines(id)
        ON DELETE CASCADE,

        CONSTRAINT fk_movement_prescription -- Reçeteyi oluşturan kullanıcının sistemde kayıtlı olmasını zorunlu kılar.
            FOREIGN KEY (prescription_id)
            REFERENCES prescriptions(id),

        CONSTRAINT fk_movement_user -- Stok değişikliğini yapan kullanıcının sistemde kayıtlı olmasını zorunlu kılar.
            FOREIGN KEY (user_id)
            REFERENCES users(id)
      
);

-- Sistem genelinde kullanılan ayarları saklar.
CREATE TABLE settings (
    setting_key VARCHAR(100) PRIMARY KEY,
    setting_value INT UNSIGNED NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP
);

-- Yönetici tarafından gerçekleştirilen işlemleri kaydeder.
CREATE TABLE audit_logs (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NULL,
    action VARCHAR(100) NOT NULL,
    details VARCHAR(500) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_audit_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE SET NULL
);