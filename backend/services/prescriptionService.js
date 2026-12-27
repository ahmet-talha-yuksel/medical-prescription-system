/*
 * Doktorlar için reçete veritabanı işlemleri.
 * Her fonksiyon doctorId alır; böylece doktor sadece kendi reçetelerini
 * görebilir veya değiştirebilir.
 * Durum akışı: draft -> pending (gönderildi) -> approved / filled / cancelled.
 * Doktor sadece "draft" reçeteleri düzenleyebilir, silebilir veya gönderebilir.
 *
 * error.status içeren hatalar (400, 404, 409) route'lar tarafından kullanıcıya olduğu gibi gönderilir.
 * Diğer hatalar 500 "sunucu hatası" olur.
 */
import pool from '../db.js';
import {validatePrescriptionInput} from '../validators/prescriptionValidator.js';


// Listedeki her medicineId'nin medicines tablosunda olduğunu kontrol eder.
// Bu olmasaydı yanlış bir id için MySQL foreign key hatası (500) verirdi.
async function assertMedicinesExist(connection, items) {
  const ids = [...new Set(items.map((item) => item.medicineId))];
  const placeholders = ids.map(() => '?').join(', ');

  const [rows] = await connection.execute(
    `SELECT id FROM medicines WHERE id IN (${placeholders})`,
    ids
  );

  if (rows.length !== ids.length) {
    const error = new Error('One or more selected medicines do not exist.');
    error.status = 400;
    throw error;
  }
}


// Ekran 3: doktorun reçete listesi, en yeni en üstte.
export async function getPrescriptionsByDoctor(doctorId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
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

// Ekran 4: "draft" durumunda yeni bir reçete ve ilaç kalemlerini oluşturur.
// Transaction kullanır: bir kalem bile başarısız olursa hiçbir şey kaydedilmez.
export async function createDraftPrescription(doctorId, patientReference, items) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
  }

  validatePrescriptionInput(patientReference, items);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    await assertMedicinesExist(connection, items);

    const [result] = await connection.execute(
      "INSERT INTO prescriptions (doctor_id, patient_reference, status) VALUES (?, ?, 'draft')",
      [doctorId, patientReference.trim()]
    );
   const prescriptionId = result.insertId;

    for (const item of items) {
      await connection.execute(
        `INSERT INTO prescription_items
           (prescription_id, medicine_id, dosage, quantity, instructions)
         VALUES (?, ?, ?, ?, ?)`,
        [
          prescriptionId,
          item.medicineId,
          item.dosage.trim(),
          item.quantity,
          item.instructions?.trim() ?? null,
        ]
      );
    }
  
  await connection.commit();

    return {
      id: prescriptionId,
      status: 'draft',
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Ekran 5: tek bir reçete ve ilaçları (ad, birim ve stok dahil).
// Reçete yoksa veya başka bir doktora aitse 404 döner.
export async function getPrescriptionById(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
  }
  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('A valid prescription ID is required.');
    error.status = 400;
    throw error;
  }

  const[rows] = await pool.execute(
    `SELECT id, patient_reference, status, created_at, updated_at
     FROM prescriptions
     WHERE id = ? AND doctor_id = ?`,
    [prescriptionId, doctorId]
  );

  if (rows.length === 0) {
    const error = new Error('Prescription not found or access denied.');
    error.status = 404;
    throw error;
  }

  const prescription = rows[0];

    const [items] = await pool.execute(
    `SELECT
       pi.medicine_id,
       m.name AS medicine_name,
       m.unit,
       m.stock_quantity,
       pi.dosage,
       pi.quantity,
       pi.instructions
     FROM prescription_items pi
     JOIN medicines m ON m.id = pi.medicine_id
     WHERE pi.prescription_id = ?
     ORDER BY pi.id`,
    [prescriptionId]
  );

  return {
    ...prescription,
    items,
  };
}

// Bir taslağı siler. Kalemleri otomatik silinir (ON DELETE CASCADE).
// Reçete artık taslak değilse 409 döner.
export async function deleteDraftPrescription(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('A valid prescription ID is required.');
    error.status = 400;
    throw error;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT status
       FROM prescriptions
       WHERE id = ? AND doctor_id = ?
       FOR UPDATE`,
      [prescriptionId, doctorId]
    );

    if (rows.length === 0) {
      const error = new Error('Prescription not found.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Only draft prescriptions can be deleted.');
      error.status = 409;
      throw error;
    }

    await connection.execute(
      `DELETE FROM prescriptions
       WHERE id = ? AND doctor_id = ? AND status = 'draft'`,
      [prescriptionId, doctorId]
    );

    await connection.commit();

    return { id: prescriptionId };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// Ekran 4 düzenleme modu: bir taslağı günceller.
// Eski kalemler silinir ve yeni liste baştan eklenir.
// FOR UPDATE satırı kilitler; iki istek aynı anda değiştiremez.
export async function updateDraftPrescription(
  doctorId,
  prescriptionId,
  patientReference,
  items
) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('A valid prescription ID is required.');
    error.status = 400;
    throw error;
  }

  validatePrescriptionInput(patientReference, items);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT status
       FROM prescriptions
       WHERE id = ? AND doctor_id = ?
       FOR UPDATE`,
      [prescriptionId, doctorId]
    );

    if (rows.length === 0) {
      const error = new Error('Prescription not found.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Only draft prescriptions can be edited.');
      error.status = 409;
      throw error;
    }

    await assertMedicinesExist(connection, items);

    await connection.execute(
      `UPDATE prescriptions
       SET patient_reference = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND doctor_id = ? AND status = 'draft'`,
      [patientReference.trim(), prescriptionId, doctorId]
    );

    await connection.execute(
      'DELETE FROM prescription_items WHERE prescription_id = ?',
      [prescriptionId]
    );

    for (const item of items) {
      await connection.execute(
        `INSERT INTO prescription_items
           (prescription_id, medicine_id, dosage, quantity, instructions)
         VALUES (?, ?, ?, ?, ?)`,
        [
          prescriptionId,
          item.medicineId,
          item.dosage.trim(),
          item.quantity,
          item.instructions?.trim() ?? null,
        ]
      );
    }

    await connection.commit();

    return {
      id: prescriptionId,
      status: 'draft',
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

// "Submit to pharmacy": durumu "draft"tan "pending"e çevirir.
// Kaydedilmiş kalemler göndermeden önce tekrar kontrol edilir.
// Bundan sonra eczacı (Kişi 2) reçeteyi görüp karşılayabilir.
export async function submitPrescription(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('A valid doctor ID is required.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('A valid prescription ID is required.');
    error.status = 400;
    throw error;
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      `SELECT patient_reference, status
       FROM prescriptions
       WHERE id = ? AND doctor_id = ?
       FOR UPDATE`,
      [prescriptionId, doctorId]
    );

    if (rows.length === 0) {
      const error = new Error('Prescription not found.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Only draft prescriptions can be submitted.');
      error.status = 409;
      throw error;
    }

    const [items] = await connection.execute(
      `SELECT medicine_id AS medicineId, dosage, quantity, instructions
       FROM prescription_items
       WHERE prescription_id = ?`,
      [prescriptionId]
    );

    validatePrescriptionInput(rows[0].patient_reference, items);

    await connection.execute(
      `UPDATE prescriptions
       SET status = 'pending', updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND doctor_id = ? AND status = 'draft'`,
      [prescriptionId, doctorId]
    );

    await connection.commit();

    return {
      id: prescriptionId,
      status: 'pending',
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}