/*
 * ProtectedRoute.jsx
 *
 * Korumalı sayfalara erişimi kontrol eder.
 * Kullanıcının giriş yapıp yapmadığını denetler.
 * Kullanıcının rolüne göre sayfa erişimini sınırlandırır.
 * Yetkisiz kullanıcıları ilgili sayfalara yönlendirir.
 */

import { Navigate, Outlet } from "react-router";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ allowedRoles = [] }) {

    // Merkezi oturum yönetiminden kullanıcı bilgilerini alıyoruz.
    const { user, isAuthenticated } = useAuth();

    // Kullanıcı giriş yapmamışsa login sayfasına yönlendiriyoruz.
    if (!isAuthenticated) {
        return <Navigate to="/login" replace />;
    }

    // Sayfa için rol kısıtlaması varsa kullanıcının rolünü kontrol ediyoruz.
    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {

        // Kullanıcı rollerine karşılık gelen ana sayfaları tanımlıyoruz.
        const dashboards = {
            admin: "/admin",
            doctor: "/doctor",
            pharmacist: "/pharmacist"
        };

        // Yetkisiz kullanıcıyı kendi paneline yönlendiriyoruz.
        return (
            <Navigate
                to={dashboards[user.role] ?? "/login"}
                replace
            />
        );
    }

    // Kullanıcının yetkisi varsa istenen sayfayı gösteriyoruz.
    return <Outlet />;
}