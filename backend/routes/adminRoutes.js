/*
 * adminRoutes.js
 *
 * Admin panelindeki kullanıcı yönetimi isteklerini karşılar.
 * Kullanıcı yetkisini kontrol eder ve ilgili service
 * fonksiyonlarını çağırır.
 */

import { Router } from "express";
import {getUsers, getUserById, updateUserRole, deleteUser, updateUserStatus, getSettings, updateSettings, getDashboardStats} from "../services/adminService.js";
import { httpError, sendError } from "../utils/httpError.js";
import { requireRole } from "../middleware/requireRole.js";
import { createAuditLog, getAuditLogs } from "../services/auditService.js";

// Yeni bir router nesnesi oluşturuyoruz.
const router = Router();

// Sadece adminlerin bu router'a erişmesine izin veriyoruz.
router.use(requireRole("admin"));


// GET /api/admin/users
// Sistemde kayıtlı bütün kullanıcıları listeler.
router.get("/users", async (req, res) => {

    try {

        // Service katmanından bütün kullanıcıları getiriyoruz.
        const users = await getUsers();

        // Kullanıcı listesini JSON formatında gönderiyoruz.
        return res.status(200).json(users);

    } catch (error) {

        // Oluşan hatayı HTTP cevabına dönüştürüyoruz.
        return sendError(res, error);
    }
});


// GET /api/admin/users/:id
// Verilen ID'ye sahip kullanıcının bilgilerini getirir.
router.get("/users/:id", async (req, res) => {

    try {

        // URL üzerinden gelen ID'yi alıp sayıya dönüştürüyoruz.
        const id = Number(req.params.id);

        // ID'nin pozitif bir tam sayı olup olmadığını kontrol ediyoruz.
        if (!Number.isInteger(id) || id <= 0) {
            throw httpError(400, "Invalid user ID.");
        }

        // Service katmanından ilgili kullanıcıyı getiriyoruz.
        const user = await getUserById(id);

        // Kullanıcının bilgilerini JSON formatında gönderiyoruz.
        return res.status(200).json(user);

    } catch (error) {

        // Oluşan hatayı HTTP cevabına dönüştürüyoruz.
        return sendError(res, error);
    }
});


// PATCH /api/admin/users/:id/role
// Verilen ID'ye sahip kullanıcının rolünü değiştirir.
router.patch("/users/:id/role", async (req, res) => {

    try {

        // URL üzerinden kullanıcının ID'sini alıyoruz.
        const id = Number(req.params.id);

        // ID'nin geçerli olup olmadığını kontrol ediyoruz.
        if (!Number.isInteger(id) || id <= 0) {
            throw httpError(400, "Invalid user ID.");
        }

        // Adminin kendi rolünü değiştirmesini engelliyoruz.
        if (id === req.user.id) {
            throw httpError(403, "You cannot change your own role.");
        }

        // İstek gövdesinden yeni rol bilgisini alıyoruz.
        const { role } = req.body ?? {};

        // Service katmanını kullanarak kullanıcının rolünü değiştiriyoruz.
        const user = await updateUserRole(id, role);

        await createAuditLog(
            req.user.id,
            "USER_ROLE_UPDATED",
            `User #${id} role changed to ${role}.`
        );

        // Güncellenmiş kullanıcı bilgilerini gönderiyoruz.
        return res.status(200).json(user);

    } catch (error) {

        // Oluşan hatayı HTTP cevabına dönüştürüyoruz.
        return sendError(res, error);
    }
});


// DELETE /api/admin/users/:id
// Verilen ID'ye sahip kullanıcıyı sistemden siler.
router.delete("/users/:id", async (req, res) => {

    try {

        // URL üzerinden silinecek kullanıcının ID'sini alıyoruz.
        const id = Number(req.params.id);

        // ID'nin geçerli olup olmadığını kontrol ediyoruz.
        if (!Number.isInteger(id) || id <= 0) {
            throw httpError(400, "Invalid user ID.");
        }

        // Adminin kendi hesabını silmesini engelliyoruz.
        if (id === req.user.id) {
            throw httpError(403, "You cannot delete your own account.");
        }

        // Service katmanını kullanarak kullanıcıyı siliyoruz.
        const result = await deleteUser(id);

        await createAuditLog(
            req.user.id,
            "USER_DELETED",
            `User #${id} was deleted.`
        );
        // Silme işleminin sonucunu kullanıcıya gönderiyoruz.
        return res.status(200).json(result);

    } catch (error) {

        // Oluşan hatayı HTTP cevabına dönüştürüyoruz.
        return sendError(res, error);
    }
});

// PATCH /api/admin/users/:id/status
// Kullanıcının hesap durumunu değiştirir.
router.patch("/users/:id/status", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            throw httpError(400, "Invalid user ID.");
        }

        if (id === req.user.id) {
            throw httpError(403, "You cannot disable your own account.");
        }

        const { is_active } = req.body ?? {};

        const user = await updateUserStatus(id, is_active);

        await createAuditLog(
            req.user.id,
            is_active ? "USER_ENABLED" : "USER_DISABLED",
            `User #${id} account was ${is_active ? "enabled" : "disabled"}.`
        );

        return res.status(200).json(user);

    } catch (error) {
        return sendError(res, error);
    }
});


// GET /api/admin/settings
// Sistem ayarlarını getirir.
router.get("/settings", async (req, res) => {
    try {

        const settings = await getSettings();

        return res.status(200).json(settings);

    } catch (error) {
        return sendError(res, error);
    }
});


// PATCH /api/admin/settings
// Düşük stok eşiğini günceller.
router.patch("/settings", async (req, res) => {
    try {

        const { low_stock_threshold } = req.body ?? {};

        const settings = await updateSettings(low_stock_threshold);
        
        await createAuditLog(
            req.user.id,
            "SETTINGS_UPDATED",
            `Low stock threshold changed to ${low_stock_threshold}.`
        );

        return res.status(200).json(settings);

    } catch (error) {
        return sendError(res, error);
    }
});


// GET /api/admin/dashboard
// Admin panelinin bütün sistem istatistiklerini getirir.
router.get("/dashboard", async (req, res) => {
    try {

        const stats = await getDashboardStats();

        return res.status(200).json(stats);

    } catch (error) {
        return sendError(res, error);
    }
});


// GET /api/admin/audit-logs
// Sistemdeki son yönetim işlemlerini getirir.
router.get("/audit-logs", async (req, res) => {

    try {

        const logs = await getAuditLogs();

        return res.status(200).json(logs);

    } catch (error) {

        return sendError(res, error);
    }
});


// Router'ı server.js içerisinde kullanabilmek için dışa aktarıyoruz.
export default router;