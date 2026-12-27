/*
 * adminService.js
 *
 * Admin panelinin sistem ayarları ve istatistikleri için
 * backend ile iletişim kurmasını sağlar.
 */

import api from "./api.js";

const adminService = {

    // Admin panelindeki sistem istatistiklerini getirir.
    getDashboardStats: () => {
        return api.get("/admin/dashboard");
    },

    // Sistem ayarlarını getirir.
    getSettings: () => {
        return api.get("/admin/settings");
    },

    // Düşük stok eşiğini günceller.
    updateSettings: (threshold) => {
        return api.patch("/admin/settings", {
            low_stock_threshold: threshold
        });
    }
};

export default adminService;