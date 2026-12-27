/*
 * adminService.js
 *
 * Admin panelindeki kullanıcı yönetimine ilişkin veritabanı
 * işlemlerini gerçekleştiren servis katmanıdır.
 *
 * Temel görevleri:
 * - Sistemde kayıtlı bütün kullanıcıları listelemek.
 * - ID bilgisine göre belirli bir kullanıcıyı getirmek.
 * - Kullanıcıların rollerini güncellemek.
 * - Kullanıcıları sistemden silmek.
 *
 * Güvenlik ve hata yönetimi:
 * - SQL Injection riskine karşı parametreli sorgular kullanır.
 * - Kullanıcıların şifre bilgilerini sorgu sonuçlarına dahil etmez.
 * - Geçersiz rolleri ve bulunamayan kullanıcıları kontrol eder.
 * - İlişkili kayıtları bulunan kullanıcıların silinmesi sırasında
 *   oluşan foreign key hatalarını yönetir.
 *
 * Kimlik doğrulama ve admin yetki kontrolleri middleware
 * ve route katmanlarında gerçekleştirilir.
 * İşlem sonuçları ilgili route fonksiyonlarına döndürülür.
 */

import pool from "../db.js";
import { httpError } from "../utils/httpError.js";


// Sistemde kayıtlı bütün kullanıcıları listeleyen fonksiyon.
export async function getUsers() {

    // MySQL sorgusu asenkron olduğu için await kullanıyoruz.
    // [users] ile sorgunun yalnızca sonuç dizisini alıyoruz.
    // Güvenlik nedeniyle password_hash sütununu getirmiyoruz.
    const [users] = await pool.query(
        "SELECT id, name, email, role, is_active, created_at FROM users"
    );

    // Kullanıcı listesini route katmanına döndürüyoruz.
    return users;
}

// Verilen ID'ye sahip kullanıcıyı getiren fonksiyon.
export async function getUserById(id) {

    // ID'ye göre veritabanında kullanıcı arıyoruz.
    // SQL Injection saldırılarını önlemek için ? kullanıyoruz.
    const [users] = await pool.query(
        "SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?",
        [id]
    );

    // Kullanıcı bulunamadıysa 404 hatası oluşturuyoruz.
    if (users.length === 0) {
        throw httpError(404, "User not found.");
    }

    // ID benzersiz olduğu için bulunan ilk kullanıcıyı döndürüyoruz.
    return users[0];
}

// Verilen ID'ye sahip kullanıcının rolünü değiştiren fonksiyon.
export async function updateUserRole(id, role) {

    // Sistemde kullanılabilecek geçerli rolleri tanımlıyoruz.
    const validRoles = ["admin", "doctor", "pharmacist"];

    // Gönderilen rol geçerli değilse 400 hatası oluşturuyoruz.
    if (!validRoles.includes(role)) {
        throw httpError(400, "Invalid role.");
    }

    // Kullanıcının veritabanında bulunup bulunmadığını kontrol ediyoruz.
    // Kullanıcı bulunamazsa getUserById zaten 404 hatası oluşturacak.
    await getUserById(id);

    // Kullanıcının rolünü veritabanında güncelliyoruz.
    // Parametrelerin sırası SQL sorgusundaki ? işaretleriyle aynı olmalı.
    await pool.query(
        "UPDATE users SET role = ? WHERE id = ?",
        [role, id]
    );

    // Kullanıcının güncellenmiş bilgilerini döndürüyoruz.
    return await getUserById(id);
}

// Verilen ID'ye sahip kullanıcıyı sistemden siler.
export async function deleteUser(id) {

    // Kullanıcının sistemde kayıtlı olduğunu kontrol ediyoruz.
    await getUserById(id);

    try {

        // Kullanıcıyı veritabanından siliyoruz.
        await pool.query(
            "DELETE FROM users WHERE id = ?",
            [id]
        );

        // Silme işleminin sonucunu döndürüyoruz.
        return { message: "User deleted successfully." };

    } catch (error) {

        // Kullanıcının ilişkili kayıtları varsa silme işlemini engelliyoruz.
        if (error.code === "ER_ROW_IS_REFERENCED_2") {
            throw httpError(409, "User has related records and cannot be deleted.");
        }

        // Beklenmeyen hataları route katmanına iletiyoruz.
        throw error;
    }
}

// Kullanıcı hesabını etkinleştirir veya devre dışı bırakır.
export async function updateUserStatus(id, isActive) {
    if (typeof isActive !== "boolean") {
        throw httpError(400, "Invalid account status.");
    }

    await getUserById(id);

    await pool.query(
        "UPDATE users SET is_active = ? WHERE id = ?",
        [isActive, id]
    );

    return await getUserById(id);
}

// Sistem genelindeki düşük stok eşiğini getirir.
export async function getSettings() {

    const [settings] = await pool.query(
        "SELECT setting_value FROM settings WHERE setting_key = ?",
        ["low_stock_threshold"]
    );

    if (settings.length === 0) {
        throw httpError(500, "System settings not found.");
    }

    return {
        low_stock_threshold: settings[0].setting_value
    };
}


// Düşük stok eşiğini günceller.
export async function updateSettings(threshold) {

    if (!Number.isInteger(threshold) ||
        threshold < 0 ||
        threshold > 1000000) {
        throw httpError(400, "Invalid low stock threshold.");
    }

    await pool.query(
        `INSERT INTO settings (setting_key, setting_value)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE setting_value = ?`,
        ["low_stock_threshold", threshold, threshold]
    );

    return await getSettings();
}


// Admin panelinde gösterilecek sistem istatistiklerini getirir.
export async function getDashboardStats() {

    const settings = await getSettings();

    // Kullanıcı istatistiklerini hesaplar.
    const [userStats] = await pool.query(`
        SELECT
            COUNT(*) AS total_users,
            COUNT(CASE WHEN role = 'admin' THEN 1 END) AS admins,
            COUNT(CASE WHEN role = 'doctor' THEN 1 END) AS doctors,
            COUNT(CASE WHEN role = 'pharmacist' THEN 1 END) AS pharmacists,
            COUNT(CASE WHEN is_active = 1 THEN 1 END) AS active_users,
            COUNT(CASE WHEN is_active = 0 THEN 1 END) AS inactive_users
        FROM users
    `);

    // İlaç ve stok istatistiklerini hesaplar.
    const [medicineStats] = await pool.query(`
        SELECT
            COUNT(*) AS total_medicines,
            COUNT(CASE WHEN stock_quantity > 0 AND stock_quantity <= ? THEN 1 END)
                AS low_stock_medicines,
            COUNT(CASE WHEN stock_quantity = 0 THEN 1 END)
                AS out_of_stock_medicines
        FROM medicines
    `, [settings.low_stock_threshold]);

    // Reçete istatistiklerini hesaplar.
    const [prescriptionStats] = await pool.query(`
        SELECT
            COUNT(*) AS total_prescriptions,
            COUNT(CASE WHEN status = 'draft' THEN 1 END)
                AS draft_prescriptions,
            COUNT(CASE WHEN status = 'pending' THEN 1 END)
                AS pending_prescriptions,
            COUNT(CASE WHEN status = 'approved' THEN 1 END)
                AS approved_prescriptions,
            COUNT(CASE WHEN status = 'filled' THEN 1 END)
                AS filled_prescriptions,
            COUNT(CASE WHEN status = 'cancelled' THEN 1 END)
                AS cancelled_prescriptions
        FROM prescriptions
    `);

    // Bütün istatistikleri tek bir nesnede birleştirir.
    return {
        ...userStats[0],
        ...medicineStats[0],
        ...prescriptionStats[0],
        ...settings
    };
}