import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import pool from '../db.js';
import {
  createDraftPrescription,
  getPrescriptionById,
  deleteDraftPrescription,
  updateDraftPrescription,
  submitPrescription,
} from '../services/prescriptionService.js';

const doctorId = 1;
const patientReference = `TEST-${randomUUID()}`;
let prescriptionId;

try {
  const created = await createDraftPrescription(
    doctorId,
    patientReference,
    [
      {
        medicineId: 1,
        dosage: 'Test doz bilgisi',
        quantity: 2,
        instructions: 'Yazılım testi',
      },
    ]
  );

  prescriptionId = created.id;

  const detail = await getPrescriptionById(doctorId, prescriptionId);

  assert.equal(detail.patient_reference, patientReference);
  assert.equal(detail.status, 'draft');
  assert.equal(detail.items.length, 1);
  assert.equal(detail.items[0].quantity, 2);

  console.log('Oluşturma ve detay testi geçti.');

  await assert.rejects(
    () => getPrescriptionById(2, prescriptionId),
    { status: 404 }
  );

  console.log('Başka doktorun erişimini engelleme testi geçti.');

  await deleteDraftPrescription(doctorId, prescriptionId);

  await assert.rejects(
    () => getPrescriptionById(doctorId, prescriptionId),
    { status: 404 }
  );

  console.log('Taslak silme testi geçti.');
  const testItems = [
  {
    medicineId: 1,
    dosage: 'Test doz bilgisi',
    quantity: 2,
    instructions: 'Yazılım testi',
  },
];

const secondDraft = await createDraftPrescription(
  doctorId,
  patientReference,
  testItems
);

prescriptionId = secondDraft.id;

testItems[0].quantity = 5;

await updateDraftPrescription(
  doctorId,
  prescriptionId,
  patientReference,
  testItems
);

const updated = await getPrescriptionById(doctorId, prescriptionId);

assert.equal(updated.status, 'draft');
assert.equal(updated.items.length, 1);
assert.equal(updated.items[0].quantity, 5);

console.log('Taslak güncelleme testi geçti.');

await submitPrescription(doctorId, prescriptionId);

const submitted = await getPrescriptionById(doctorId, prescriptionId);

assert.equal(submitted.status, 'pending');

console.log('Eczacıya gönderme testi geçti.');

await assert.rejects(
  () => updateDraftPrescription(
    doctorId,
    prescriptionId,
    patientReference,
    testItems
  ),
  { status: 409 }
);

await assert.rejects(
  () => deleteDraftPrescription(doctorId, prescriptionId),
  { status: 409 }
);

console.log('Gönderilen reçeteyi düzenleme ve silme engeli testi geçti.');

} catch (error) {
  console.error('Test başarısız:', error.message);
  process.exitCode = 1;
} finally {
  try {
    if (prescriptionId) {
      await pool.execute(
        'DELETE FROM prescriptions WHERE id = ? AND patient_reference = ?',
        [prescriptionId, patientReference]
      );
    }
  } finally {
    await pool.end();
  }
}