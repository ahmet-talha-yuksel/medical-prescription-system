function invalidInput(message) {
    const error = new Error(message);
    error.status = 400;
    throw error;
}

export function validatePrescriptionInput(patientReference, items) {
    if (typeof patientReference !== 'string' || patientReference.trim().length === 0 || patientReference.length > 100) {
        invalidInput('Geçerli bir hasta referansı gerekiyor (1-100 karakter).');
    }

    if (!Array.isArray(items) || items.length === 0) {
        invalidInput('Geçerli bir ilaç listesi gerekiyor.');
    }

    for (const item of items) {
    if (!item || !Number.isInteger(item.medicineId) || item.medicineId <= 0) {
      invalidInput('Geçerli bir ilaç seçmelisiniz.');
    }

    if (
      typeof item.dosage !== 'string' ||
      item.dosage.trim().length === 0 ||
      item.dosage.trim().length > 100
    ) {
      invalidInput('Doz bilgisi 1–100 karakter olmalıdır.');
    }

    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      invalidInput('İlaç miktarı pozitif bir tam sayı olmalıdır.');
    }

    if (item.instructions != null && typeof item.instructions !== 'string') {
      invalidInput('Kullanım açıklaması metin olmalıdır.');
    }
  }
}