/**
 * AUTHENTICATION ROUTES
 *
 * Frontend'den gelen kayıt ve giriş isteklerini karşılar.
 * İş mantığını authService.js dosyasına devreder.
 *
 * POST /api/auth/register:
 * - Kayıt bilgilerini req.body üzerinden alır.
 * - Register fonksiyonunu çağırır.
 * - Başarılı işlemde 201 durum koduyla kullanıcıyı döndürür.
 *
 * POST /api/auth/login:
 * - E-posta ve şifre bilgilerini req.body üzerinden alır.
 * - Login fonksiyonunu çağırır.
 * - Başarılı işlemde 200 durum koduyla token ve kullanıcıyı döndürür.
 *
 * İşlem sırasında oluşan hatalar sendError fonksiyonu
 * kullanılarak HTTP yanıtlarına dönüştürülür.
 *
 * Route ve Service katmanları sorumlulukların ayrılması
 * (Separation of Concerns) amacıyla ayrı tutulmuştur.
 */
import { Router } from "express";
import { register, login } from "../services/authService.js";
import { sendError } from "../utils/httpError.js";


const router = Router();

// Kullanıcı kayıt işlemi için gelen POST isteklerini karşılar.
router.post("/register", async (req, res) => {

    try{
        // Frontend'den gelen kayıt bilgilerini istek gövdesinden alır.
        // İstek gövdesi yoksa boş bir nesne kullanır.
        const { name, email, password, role } = req.body ?? {};

        // AuthService içerisindeki register fonksiyonunu çağırır
        // ve kayıt işleminin tamamlanmasını bekler.
        const user = await register(name, email, password, role);

        // Kayıt başarılıysa 201 (Created) durum koduyla
        // oluşturulan kullanıcı bilgilerini JSON olarak döndürür.
        return res.status(201).json(user);
    }
    catch (error) {
        // Kayıt sırasında oluşan hataları frontend'e iletir.
        return sendError(res, error);
    }
});

// Kullanıcı giriş işlemi için gelen POST isteklerini karşılar.
router.post("/login", async (req, res) => {

    try {
        // Frontend'den gelen e-posta ve şifreyi alır.
        const { email, password } = req.body ?? {};

        // AuthService içerisindeki login fonksiyonunu çağırır.
        const result = await login(email, password);

        // Giriş başarılıysa token ve kullanıcı bilgilerini döndürür.
        return res.status(200).json(result);

    } 
    catch (error) {

        // Giriş sırasında oluşan hataları frontend'e iletir.
        return sendError(res, error);
    }

});

export default router;