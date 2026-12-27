/*
 * userService.js
 *
 * Admin panelindeki kullanıcı yönetimine ilişkin
 * HTTP isteklerini gerçekleştirir.
 *
 * Kullanıcıları listeler, ID ile kullanıcı getirir,
 * kullanıcı rollerini günceller ve kullanıcıları siler.
 * Backend ile iletişim için ortak API istemcisini kullanır.
 */

import api from "./api.js";

const userService = {

    // Sistemdeki bütün kullanıcıları getirir.
    getUsers: () => {
        return api.get("/admin/users");
    },

    // Verilen ID'ye sahip kullanıcıyı getirir.
    getUserById: (id) => {
        return api.get(`/admin/users/${id}`);
    },

    // Verilen kullanıcının rolünü günceller.
    updateUserRole: (id, role) => {
        return api.patch(`/admin/users/${id}/role`, {
            role
        });
    },

    // Kullanıcının hesap durumunu değiştirir.
    updateUserStatus(id, isActive) {
        return api.patch(`/admin/users/${id}/status`, {
            is_active: isActive
        });
    },

    
    // Verilen ID'ye sahip kullanıcıyı siler.
    deleteUser: (id) => {
        return api.delete(`/admin/users/${id}`);
    }
};

export default userService;