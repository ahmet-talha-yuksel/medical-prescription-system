/**
 * AUTHENTICATION SERVICE
 *
 * Kullanıcı kayıt ve giriş işlemlerinin iş mantığını yönetir.
 * HTTP istekleri ve yanıtlarıyla doğrudan ilgilenmez.
 *
 * register():
 * - Kullanıcı bilgilerini doğrular.
 * - E-posta adresinin kullanımda olup olmadığını kontrol eder.
 * - Şifreyi bcrypt ile hashler.
 * - Yeni kullanıcıyı MySQL veritabanına kaydeder.
 *
 * login():
 * - E-posta adresi üzerinden kullanıcıyı bulur.
 * - Girilen şifreyi kayıtlı hash ile karşılaştırır.
 * - Başarılı girişte JWT ve kullanıcı bilgilerini döndürür.
 *
 * Hatalar httpError fonksiyonuyla oluşturulur
 * ve route katmanına iletilir.
 */

import pool from "../db.js";
import { httpError } from "../utils/httpError.js";
import bcrypt from "bcryptjs"; // Database'e kaydedilen şifreleri hashlemek için kullanıyoruz.
import jwt from "jsonwebtoken"; // Kullanıcı giriş yaptığında sistemin sonradan onu tanıyabilmesini sağlar.

export async function register(name, email, password, role) {

    // Zorunlu alanların doldurulmasını kontrol eder.
    if (!name || !email || !password || !role) {
        throw httpError(400, "All fields are required.");
    }

    // Kayıt sırasında yalnızca doktor ve eczacı rollerine izin verir.
    if (role !== "doctor" && role !== "pharmacist") {
        throw httpError(400, "Invalid role.");
    }

    // İsim e-posta ve şifrenin metin olmasını kontrol eder.
    if (typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string") {
        throw httpError(400, "Invalid input type.");
    }

    // Temizlik işlemleri
    name = name.trim();
    email = email.trim().toLowerCase();

    // Uzunlukları ve geçersiz formatları kontrol eder.
    if (name.length === 0 || name.length > 100) {
        throw httpError(400, "Invalid name length.");
    }

    if (email.length > 150 || !email.includes("@")) {
        throw httpError(400, "Invalid email.");
    }

    if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
        throw httpError(400, "Invalid password length.");
    }

    // E-posta adresinin daha önce kullanılıp kullanılmadığını kontrol eder.
    const [users] = await pool.query(
        "SELECT id FROM users WHERE email = ?",
        [email]
    );

    if (users.length > 0) {
        throw httpError(409, "Email already exists.");
    }

    // Kullanıcının şifresini veritabanına kaydetmeden önce hashler.
    const passwordHash = await bcrypt.hash(password, 10);

    try {
        // Yeni kullanıcıyı veritabanına kaydeder.
        const [result] = await pool.query(
            "INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)",
            [name, email, passwordHash, role]
        );

        // Oluşturulan kullanıcının şifre dışındaki bilgilerini döndürür.
        return {
            id: result.insertId,
            name: name,
            email: email,
            role: role
        };

    } catch (error) {

        // Aynı e-posta ile eş zamanlı kayıt yapılmasını kontrol eder.
        if (error.code === "ER_DUP_ENTRY") {
            throw httpError(409, "Email already exists.");
        }

        // Diğer hataları üst katmana iletir.
        throw error;
    }
}

export async function login(email, password) {

    // Zorunlu alan kontrolü
    if (!email || !password) {
        throw httpError(400, "Email and password are required.");
    }

    // Veri tipi kontrolü
    if (typeof email !== "string" ||
        typeof password !== "string") {
        throw httpError(400, "Invalid input type.");
    }

    // E-posta adresini düzenler.
    email = email.trim().toLowerCase();

    if (email.length === 0 || email.length > 150 ||
        !email.includes("@") ||
        Buffer.byteLength(password, "utf8") > 72) {
        throw httpError(400, "Invalid input.");
    }

    // E-posta adresine ait kullanıcı bilgilerini getirir.
    const [users] = await pool.query(
        "SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = ?",
        [email]
    );

    // Kullanıcı mevcut mu
    if (users.length === 0) {
        throw httpError(401, "Invalid email or password.");
    }

    const user = users[0];

    // Girilen şifreyi veritabanındaki hash ile karşılaştırır.
    const isPasswordValid = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isPasswordValid) {
        throw httpError(401, "Invalid email or password.");
    }

    // Devre dışı bırakılan hesapların giriş yapmasını engeller.
    if (!user.is_active) {
        throw httpError(403, "Your account is disabled.");
    }
    // Başarılı giriş yapan kullanıcı için JWT oluşturur.
    const token = jwt.sign(
        {
            id: user.id,
            role: user.role
        },
        process.env.JWT_SECRET,
        {
            expiresIn: "1h"
        }
    );

    // Token ve kullanıcı bilgilerini döndürür.
    return {
        token: token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role
        }
    };
}