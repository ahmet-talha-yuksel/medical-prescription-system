CREATE DATABASE IF NOT EXISTS medical_prescrption_system
CHARACTER SET utf8mb4;

USE medical_prescrption_system;

CREATE TABLE prescriptons (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    doctor_id INT UNSIGNED NOT NULL,
    patient_id INT UNSIGNED NOT NULL,
    status ENUM('draft', 'pending', 'filled', 'cancelled')
        NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
)

CREATE TABLE prescription_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    prescription_id INT UNSIGNED NOT NULL,
    medicine_id INT UNSIGNED NOT NULL,
    dosage VARCHAR(100) NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    instructions TEXT,

    CONSTRAINT chk_item_quantity
        CHECK (quantity > 0),

    CONSTRAINT fk_item_prescription
        FOREIGN KEY (prescription_id)
        REFERENCES prescriptions(id)
        ON DELETE CASCADE
);