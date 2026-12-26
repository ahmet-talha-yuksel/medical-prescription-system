import express from 'express';
import pool from './db.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import pharmacistRoutes from './routes/pharmacistRoutes.js';
const app = express();
const PORT = 3001;

app.use(express.json());

// GEÇİCİ: Kişi 3'ün auth middleware'i hazır olunca silinecek.
if(process.env.DEV_FAKE_DOCTOR === 'true'){
    app.use((req, res, next) =>{
        req.user = {id: 1, role: 'doctor'};
        next();
    });
}
app.use('/api/prescriptions', prescriptionRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/pharmacists', pharmacistRoutes);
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

