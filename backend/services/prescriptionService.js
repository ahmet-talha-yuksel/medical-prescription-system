/*
 * Prescription database logic for doctors.
 * Every function takes the doctorId, so a doctor can only see or change
 * their own prescriptions.
 * Status flow: draft -> pending (submitted) -> approved / filled / cancelled.
 * Doctors can edit, delete or submit only "draft" prescriptions.
 *
 * Errors with error.status (400, 404, 409) are sent to the user as-is by the routes.
 * Other errors become a 500 "server error".
 */
import pool from '../db.js';
import {validatePrescriptionInput} from '../validators/prescriptionValidator.js';


// Checks that every medicineId in the list exists in the medicines table.
// Without this, MySQL would give a foreign key error (500) for a wrong id.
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


// Screen 3: list of the doctor's prescriptions, newest first.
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

// Screen 4: creates a new prescription with status "draft" and its medicine items.
// Uses a transaction: if one item fails, nothing is saved.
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

// Screen 5: one prescription with its medicines (name, unit and stock included).
// Returns 404 if it does not exist or belongs to another doctor.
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

// Deletes a draft. Its items are deleted automatically (ON DELETE CASCADE).
// Returns 409 if the prescription is not a draft anymore.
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

// Edit mode of Screen 4: updates a draft.
// The old items are deleted and the new list is inserted again.
// FOR UPDATE locks the row, so two requests cannot change it at the same time.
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

// "Submit to pharmacy": changes status from "draft" to "pending".
// The saved items are checked again before submitting.
// After this, the pharmacist (Person 2) can see and fill it.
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