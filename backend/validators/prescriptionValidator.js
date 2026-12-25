// Throws a 400 error with a message the user can read.
function invalidInput(message) {
  const error = new Error(message);
  error.status = 400;
  throw error;
}

// Checks the prescription data sent by the doctor:
//  - patient reference: 1-100 characters
//  - at least one medicine, and no medicine twice
//  - each item: valid medicineId, dosage 1-100 characters,
//    quantity a positive whole number, instructions text up to 1000 characters
// Used when creating, updating and submitting.
export function validatePrescriptionInput(patientReference, items) {
  if (typeof patientReference !== 'string' || patientReference.trim().length === 0 || patientReference.length > 100) {
    invalidInput('A valid patient reference is required (1-100 characters).');
  }

  if (!Array.isArray(items) || items.length === 0) {
    invalidInput('A non-empty medicine list is required.');
  }

  const seenMedicineIds = new Set();

  for (const item of items) {
    if (!item || !Number.isInteger(item.medicineId) || item.medicineId <= 0) {
      invalidInput('Please select a valid medicine.');
    }

    if (seenMedicineIds.has(item.medicineId)) {
      invalidInput('The same medicine cannot be added twice.');
    }
    seenMedicineIds.add(item.medicineId);

    if (
      typeof item.dosage !== 'string' ||
      item.dosage.trim().length === 0 ||
      item.dosage.trim().length > 100
    ) {
      invalidInput('Dosage must be between 1 and 100 characters.');
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      invalidInput('Medicine quantity must be a positive integer.');
    }

    if (item.instructions != null) {
      if (typeof item.instructions !== 'string') {
        invalidInput('Usage instructions must be text.');
      }
      if (item.instructions.length > 1000) {
        invalidInput('Usage instructions can be at most 1000 characters.');
      }
    }
  }
}