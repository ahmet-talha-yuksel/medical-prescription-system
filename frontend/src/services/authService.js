/*
 * authService.js
 *
 * Kullanıcıların kayıt ve giriş işlemlerine ilişkin
 * HTTP isteklerini yönetir.
 * Backend ile iletişim kurmak için ortak API
 * istemcisini kullanır.
 */

import api from "./api.js";

const authService = {

    // Kullanıcının giriş bilgilerini backend'e gönderir.
    login: (email, password) => {
        return api.post("/auth/login", {
            email,
            password
        });
    },

    // Yeni kullanıcı oluşturmak için kayıt bilgilerini gönderir.
    register: (name, email, password, role) => {
        return api.post("/auth/register", {
            name,
            email,
            password,
            role
        });
    }
};

export default authService;