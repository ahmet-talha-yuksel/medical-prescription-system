import pool from '../db.js';

export async function getPrescriptionsByDoctor(doctorId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }

  const [rows] = await pool.execute(
    `SELECT
       id,
       patient_reference,
       status,
       created_at,
       updated_at
     FROM prescriptions
     WHERE doctor_id = ?
     ORDER BY created_at DESC, id DESC`,
    [doctorId]
  );

  return rows;
}