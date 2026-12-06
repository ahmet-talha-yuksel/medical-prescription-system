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
        dosage: 'Test dosage',
        quantity: 2,
        instructions: 'Software test',
      },
    ]
  );

  prescriptionId = created.id;

  const detail = await getPrescriptionById(doctorId, prescriptionId);

  assert.equal(detail.patient_reference, patientReference);
  assert.equal(detail.status, 'draft');
  assert.equal(detail.items.length, 1);
  assert.equal(detail.items[0].quantity, 2);

  console.log('Creation and details test passed.');

  await assert.rejects(
    () => getPrescriptionById(2, prescriptionId),
    { status: 404 }
  );

  console.log('Other-doctor access restriction test passed.');

  await deleteDraftPrescription(doctorId, prescriptionId);

  await assert.rejects(
    () => getPrescriptionById(doctorId, prescriptionId),
    { status: 404 }
  );

  console.log('Draft deletion test passed.');
  const testItems = [
  {
    medicineId: 1,
    dosage: 'Test dosage',
    quantity: 2,
    instructions: 'Software test',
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

console.log('Draft update test passed.');

await submitPrescription(doctorId, prescriptionId);

const submitted = await getPrescriptionById(doctorId, prescriptionId);

assert.equal(submitted.status, 'pending');

console.log('Submission to pharmacy test passed.');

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

console.log('Submitted prescription update and deletion restrictions test passed.');

} catch (error) {
  console.error('Test failed:', error.message);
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