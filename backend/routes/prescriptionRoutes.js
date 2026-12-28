/*
 * Doktorlar için HTTP endpoint'leri: /api/prescriptions
 *   GET    /             -> reçetelerimi listele
 *   POST   /             -> taslak oluştur
 *   GET    /:id          -> tek bir reçetenin detayı
 *   PUT    /:id          -> taslağı güncelle
 *   DELETE /:id          -> taslağı sil
 *   POST   /:id/submit   -> taslağı eczaneye gönder
 *
 * Her route: 1) girişi (401) ve doktor rolünü (403) kontrol eder,
 *             2) servisi çağırır, 3) hataları HTTP cevabına çevirir.
 * req.user değerini auth middleware'i doldurur (Kişi 3).
 */
import {Router} from 'express';
import {createDraftPrescription, getPrescriptionsByDoctor, getPrescriptionById, deleteDraftPrescription,updateDraftPrescription,submitPrescription} from '../services/prescriptionService.js';

const router = Router();

// Reçetelerimi listele (Ekran 3)
router.get('/', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Unauthorized access. Please sign in.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Access denied. Only doctors can create prescriptions.',
        });
    }
    try {
        const prescriptions = await getPrescriptionsByDoctor(req.user.id);
        
        return res.status(200).json(prescriptions);
    } catch (error) {
        console.error('Error loading prescriptions:', error.code ?? error.name);
        return res.status(500).json({
            message: 'A server error occurred while loading prescriptions.',
        });
    }
});

// Yeni taslak oluştur (Ekran 4)
router.post('/', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Unauthorized access. Please sign in.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Access denied. Only doctors can create prescriptions.',
        });
    }
    try {
        const { patientReference, items } = req.body ?? {};
        
        const prescriptionn = await createDraftPrescription(req.user.id, patientReference, items);

        return res.status(201).json(prescriptionn);
      } catch (error) {
    if (error.status === 400) {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error(
      'Error creating prescription:',
      error.code ?? error.name
    );

    return res.status(500).json({
      message: 'A server error occurred while creating the prescription.',
    });
  }
});

// Tek bir reçetenin detayı (Ekran 5)
router.get('/:id', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Unauthorized access. Please sign in.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Access denied. Only doctors can view prescriptions.',
        });
    }
    try {
        const prescriptionId = Number(req.params.id);
        const prescription = await getPrescriptionById(req.user.id, prescriptionId);

        return res.status(200).json(prescription);
    } catch (error) {
        if (error.status === 400 || error.status === 404) {
            return res.status(error.status).json({
                message: error.message,
            });
        }
        console.error('Error loading prescription:', error.code ?? error.name);
        return res.status(500).json({
            message: 'Could not load prescription details.',
        });
    }
});

// Taslağı sil. Başarılı olursa 204 (içerik yok) döner.
router.delete('/:id', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Please sign in.',
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Doctor access is required for this action.',
    });
  }

  try {
    const prescriptionId = Number(req.params.id);

    await deleteDraftPrescription(req.user.id, prescriptionId);

    return res.status(204).send();
  } catch (error) {
    if (
      error.status === 400 ||
      error.status === 404 ||
      error.status === 409
    ) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    console.error('Error deleting prescription:', error.code ?? error.name);

    return res.status(500).json({
      message: 'Could not delete the prescription.',
    });
  }
});

// Taslağı güncelle (Ekran 4 düzenleme modu)
router.put('/:id', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Please sign in.',
    });
  }
  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Doctor access is required for this action.',
    });
  }
  try {
    const prescriptionId = Number(req.params.id);
    const { patientReference, items } = req.body ?? {};

    const updatedPrescription = await updateDraftPrescription(
      req.user.id,
      prescriptionId,
      patientReference,
      items
    );

    return res.status(200).json(updatedPrescription);
  } catch (error) {
    if (error.status === 400 || error.status === 404 || error.status === 409) {
      return res.status(error.status).json({
        message: error.message,
      });
    }
    console.error('Error updating prescription:', error.code ?? error.name);
    return res.status(500).json({
      message: 'Could not update the prescription.',
    });
  }
});

// Taslağı eczaneye gönder (durum: draft -> pending)
router.post('/:id/submit', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Please sign in.',
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Doctor access is required for this action.',
    });
  }

  try {
    const prescriptionId = Number(req.params.id);

    const prescription = await submitPrescription(
      req.user.id,
      prescriptionId
    );

    return res.status(200).json(prescription);
  } catch (error) {
    if (
      error.status === 400 ||
      error.status === 404 ||
      error.status === 409
    ) {
      return res.status(error.status).json({
        message: error.message,
      });
    }

    console.error('Error submitting prescription:', error.code ?? error.name);

    return res.status(500).json({
      message: 'Could not submit the prescription.',
    });
  }
});

export default router;
