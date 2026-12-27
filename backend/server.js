import express from 'express';
import pool from './db.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
// import pharmacistRoutes from './routes/pharmacistRoutes.js'; // dosyalar geldiğinde yorum satırı gidecek
import authRoutes from './routes/authRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { authMiddleware } from './middleware/authMiddleware.js';

const app = express();
const PORT = 3001;

app.use(express.json());

// Kayıt ve giriş işlemleri kimlik doğrulaması gerektirmez.
app.use('/api/auth', authRoutes);

// Korunan endpointlerde önce kullanıcının kimliği doğrulanır.
app.use('/api/prescriptions', authMiddleware, prescriptionRoutes);
app.use('/api/medicines', authMiddleware, medicineRoutes);
// app.use('/api/pharmacists', authMiddleware, pharmacistRoutes); // dosyalar geldiğinde yorum satırı gidece

// Önce kullanıcının kimliğini doğruluyoruz,
// ardından admin router'ına yönlendiriyoruz.
app.use('/api/admin', authMiddleware, adminRoutes);

app.get('/api/health', async (req, res) => {
    try {
        await pool.query('SELECT 1');

        res.json({
            message: 'Backend is healthy and connected to the database.',
        });
    } catch (error) {
        console.error('Database connection error:', error.code);
        res.status(503).json({
            message: 'Backend is unhealthy or cannot connect to the database.',
        })
    }
});

app.listen(PORT, '127.0.0.1', () => {
    console.log(`Server is running on http://127.0.0.1:${PORT}`);
});

