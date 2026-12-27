/**
 * AUTHENTICATION MIDDLEWARE
 *
 * Korunan endpointlere gelen HTTP isteklerinin
 * kimlik doğrulamasını gerçekleştirir.
 *
 * - Authorization başlığından Bearer tokenını alır.
 * - JWT'nin imzasını ve geçerlilik süresini doğrular.
 * - Kullanıcının veritabanındaki güncel rolünü sorgular.
 * - Kullanıcı bilgilerini req.user nesnesine ekler.
 * - Doğrulama başarılıysa next() ile isteği devam ettirir.
 * - Doğrulama başarısızsa HTTP hata yanıtı döndürür.
 *
 * Kimlik doğrulamasından sorumludur.
 * Rol bazlı yetkilendirme requireRole.js tarafından yapılır.
 */
import jwt from "jsonwebtoken";
import pool from "../db.js";
import { httpError, sendError } from "../utils/httpError.js";

export async function authMiddleware(req, res, next) {

    // HTTP isteğinin Authorization başlığını alır.
    const authHeader = req.headers.authorization;

    // Kullanıcının token gönderip göndermediğini kontrol eder.
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return sendError(res, httpError(401, "Please sign in."));
    }

    // Authorization başlığından JWT tokenını ayırır.
    const token = authHeader.slice(7);

    let decoded;

    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } 
    catch (error) {
        return sendError(res, httpError(401, "Invalid or expired token."));
    }

    // Token içerisindeki kullanıcı ID'sini kontrol eder.
    if (!Number.isInteger(decoded.id) || decoded.id <= 0) {
        return sendError(res, httpError(401, "Invalid token."));
    }

    try {
        // Kullanıcının veritabanındaki güncel bilgilerini getirir.
        const [users] = await pool.query(
            "SELECT id, role, is_active FROM users WHERE id = ?",
            [decoded.id]
        );

        // Kullanıcı hesabı yoksa isteği durdurur.
        if (users.length === 0) {
            return sendError(res, httpError(401, "User not found."));
        }

        // Devre dışı bırakılmış hesapların mevcut token ile erişimini engeller.
        if (!users[0].is_active) {
            return sendError(res, httpError(403, "Your account is disabled."));
        }
        // Kullanıcının bilgilerini HTTP isteğine ekler.
        req.user = users[0];

        // İsteğin sonraki aşamaya geçmesini sağlar.
        next();

    } 
    catch (error) {
        return sendError(res, error);
    }
}