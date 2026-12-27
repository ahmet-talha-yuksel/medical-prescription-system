/*
 * auditService.js
 *
 * Sistem üzerinde gerçekleştirilen yönetim işlemlerini
 * veritabanına kaydeder ve son işlem kayıtlarını getirir.
 */

import pool from "../db.js";

// Gerçekleştirilen işlemi veritabanına kaydeder.
export async function createAuditLog(userId, action, details) {

    await pool.query(
        "INSERT INTO audit_logs (user_id, action, details) VALUES (?, ?, ?)",
        [userId, action, details]
    );
}

// Sistemde gerçekleştirilen son 20 işlemi getirir.
export async function getAuditLogs() {

    const [logs] = await pool.query(`
        SELECT
            audit_logs.id,
            audit_logs.user_id,
            users.name AS user_name,
            audit_logs.action,
            audit_logs.details,
            audit_logs.created_at
        FROM audit_logs
        LEFT JOIN users ON audit_logs.user_id = users.id
        ORDER BY audit_logs.created_at DESC, audit_logs.id DESC
        LIMIT 20
    `);

    return logs;
}