import pool from '../db.js';
import {validatePrescriptionInput} from '../validators/prescriptionValidator.js';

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

export async function createDraftPrescription(doctorId, patientReference, items) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }

  validatePrescriptionInput(patientReference, items);

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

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

export async function getPrescriptionById(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }
  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('Geçerli bir reçete kimliği gerekiyor.');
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
    const error = new Error('Reçete bulunamadı veya yetkisiz erişim.');
    error.status = 404;
    throw error;
  }

  const prescription = rows[0];

  const [items] = await pool.execute(
    `SELECT medicine_id, dosage, quantity, instructions
     FROM prescription_items
     WHERE prescription_id = ?`,
    [prescriptionId]
  );

  return {
    ...prescription,
    items,
  };
}

export async function deleteDraftPrescription(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('Geçerli bir reçete kimliği gerekiyor.');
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
      const error = new Error('Reçete bulunamadı.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Yalnızca taslak reçeteler silinebilir.');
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

export async function updateDraftPrescription(
  doctorId,
  prescriptionId,
  patientReference,
  items
) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('Geçerli bir reçete kimliği gerekiyor.');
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
      const error = new Error('Reçete bulunamadı.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Yalnızca taslak reçeteler düzenlenebilir.');
      error.status = 409;
      throw error;
    }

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

export async function submitPrescription(doctorId, prescriptionId) {
  if (!Number.isInteger(doctorId) || doctorId <= 0) {
    throw new Error('Geçerli bir doktor kimliği gerekiyor.');
  }

  if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
    const error = new Error('Geçerli bir reçete kimliği gerekiyor.');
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
      const error = new Error('Reçete bulunamadı.');
      error.status = 404;
      throw error;
    }

    if (rows[0].status !== 'draft') {
      const error = new Error('Yalnızca taslak reçeteler gönderilebilir.');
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