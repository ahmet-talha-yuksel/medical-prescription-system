/*
 * AuthContext.jsx
 *
 * Uygulamanın merkezi oturum yönetimini gerçekleştirir.
 * Kullanıcı bilgilerini ve JWT token'ını yönetir.
 * Kayıt, giriş ve çıkış işlemlerini gerçekleştirir.
 * Sayfa yenilendiğinde oturum bilgilerini geri yükler.
 * Token süresi dolduğunda oturumu kapatır.
 * Oturum bilgilerini diğer bileşenlerle paylaşır.
 */

import { createContext, useContext, useState, useEffect } from "react";
import authService from "../services/authService.js";

// Oturum bilgilerinin paylaşılacağı Context nesnesi.
export const AuthContext = createContext(null);

// JWT token'ının son geçerlilik zamanını hesaplar.
function getTokenExpiration(token) {
    try {
        // JWT'nin kullanıcı bilgilerini içeren ikinci bölümünü alıyoruz.
        const payload = token.split(".")[1];

        // Base64URL formatını Base64 formatına dönüştürüyoruz.
        const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");

        // Token içerisindeki JSON verisini okuyoruz.
        const decoded = JSON.parse(atob(base64));

        // Saniye cinsinden olan zamanı milisaniyeye dönüştürüyoruz.
        return Number(decoded.exp) * 1000;
    } catch {
        // Token okunamazsa geçersiz kabul ediyoruz.
        return 0;
    }
}

// Tarayıcıda kayıtlı oturum bilgilerini geri yükler.
function getStoredSession() {
    try {
        const token = localStorage.getItem("token");
        const user = JSON.parse(localStorage.getItem("user"));

        const expiration = getTokenExpiration(token);

        // Kullanıcı veya token yoksa ya da token geçersizse
        // boş oturum döndürüyoruz.
        if (
            !token ||
            !user ||
            !Number.isFinite(expiration) ||
            expiration <= Date.now()
        ) {
            return { user: null, token: null };
        }

        return { user, token };
    } catch {
        // Saklanan bilgiler bozuksa boş oturum oluşturuyoruz.
        return { user: null, token: null };
    }
}

// Oturum bilgilerini alt bileşenlerle paylaşan Provider.
export function AuthProvider({ children }) {

    // Sayfa yenilendiğinde kayıtlı oturumu geri yüklüyoruz.
    const [session, setSession] = useState(getStoredSession);

    // Oturum nesnesinden kullanıcı ve token bilgilerini alıyoruz.
    const { user, token } = session;

    // Kullanıcının giriş yapıp yapmadığını belirliyoruz.
    const isAuthenticated = Boolean(user && token);

    // Kullanıcının giriş işlemini gerçekleştirir.
    async function login(email, password) {

        // Backend'den giriş işleminin sonucunu bekliyoruz.
        const result = await authService.login(email, password);

        // Oturum bilgilerini tarayıcıya kaydediyoruz.
        localStorage.setItem("token", result.token);
        localStorage.setItem("user", JSON.stringify(result.user));

        // React içerisindeki oturum bilgilerini güncelliyoruz.
        setSession({
            user: result.user,
            token: result.token
        });

        // Giriş yapan kullanıcının bilgilerini döndürüyoruz.
        return result.user;
    }

    // Yeni kullanıcının kayıt işlemini gerçekleştirir.
    async function register(name, email, password, role) {

        // Kayıt bilgilerini backend'e gönderiyoruz.
        return await authService.register(
            name,
            email,
            password,
            role
        );
    }

    // Kullanıcının mevcut oturumunu sonlandırır.
    function logout() {

        // Tarayıcıda saklanan oturum bilgilerini siliyoruz.
        localStorage.removeItem("token");
        localStorage.removeItem("user");

        // React içerisindeki oturum bilgilerini temizliyoruz.
        setSession({
            user: null,
            token: null
        });
    }

    // Token süresini takip ederek süresi dolan oturumu kapatır.
    useEffect(() => {

        // Geçerli bir oturum yoksa eski kayıtları temizliyoruz.
        if (!token) {
            localStorage.removeItem("token");
            localStorage.removeItem("user");
            return;
        }

        // Token'ın geçerlilik süresinden kalan zamanı hesaplıyoruz.
        const remainingTime = getTokenExpiration(token) - Date.now();

        // Token geçersizse veya süresi dolmuşsa oturumu kapatıyoruz.
        if (!Number.isFinite(remainingTime) || remainingTime <= 0) {
            logout();
            return;
        }

        // Token süresi dolduğunda logout fonksiyonunu çalıştırıyoruz.
        const timer = setTimeout(logout, remainingTime);

        // Token değiştiğinde eski zamanlayıcıyı temizliyoruz.
        return () => clearTimeout(timer);

    }, [token]);

    // Oturum bilgilerini ve fonksiyonlarını diğer bileşenlerle paylaşıyoruz.
    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated,
                login,
                register,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

// Diğer bileşenlerin oturum bilgilerine kolayca erişmesini sağlar.
export function useAuth() {

    const context = useContext(AuthContext);

    // AuthProvider dışında kullanım yapılmasını engelliyoruz.
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider.");
    }

    return context;
}