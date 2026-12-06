function invalidInput(message) {
    const error = new Error(message);
    error.status = 400;
    throw error;
}

export function validatePrescriptionInput(patientReference, items) {
    if (typeof patientReference !== 'string' || patientReference.trim().length === 0 || patientReference.length > 100) {
        invalidInput('A valid patient reference is required (1-100 characters).');
    }

    if (!Array.isArray(items) || items.length === 0) {
        invalidInput('A non-empty medicine list is required.');
    }

    for (const item of items) {
    if (!item || !Number.isInteger(item.medicineId) || item.medicineId <= 0) {
      invalidInput('Please select a valid medicine.');
    }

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

    if (item.instructions != null && typeof item.instructions !== 'string') {
      invalidInput('Usage instructions must be text.');
    }
  }
}