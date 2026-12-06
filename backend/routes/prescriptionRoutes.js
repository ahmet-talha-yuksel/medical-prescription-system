import {Router} from 'express';
import {createDraftPrescription, getPrescriptionsByDoctor, getPrescriptionById, deleteDraftPrescription,updateDraftPrescription,submitPrescription} from '../services/prescriptionService.js';

const router = Router();

router.get('/', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Yetkisiz erişim. Lütfen giriş yapın.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Yetkisiz erişim. Sadece doktorlar reçete oluşturabilir.',
        });
    }
    try {
        const prescriptions = await getPrescriptionsByDoctor(req.user.id);
        
        return res.status(200).json(prescriptions);
    } catch (error) {
        console.error('Reçeteler alınırken hata oluştu:', error.code ?? error.name);
        return res.status(500).json({
            message: 'Reçeteler alınırken sunucu hatası oluştu.',
        });
    }
});

router.post('/', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Yetkisiz erişim. Lütfen giriş yapın.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Yetkisiz erişim. Sadece doktorlar reçete oluşturabilir.',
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
      'Reçete oluşturulurken hata oluştu:',
      error.code ?? error.name
    );

    return res.status(500).json({
      message: 'Reçete oluşturulurken sunucu hatası oluştu.',
    });
  }
});

router.get('/:id', async (req, res) => {
    if (!req.user) {
        return res.status(401).json({
            message: 'Yetkisiz erişim. Lütfen giriş yapın.',
        });
    }
    if (req.user.role !== 'doctor') {
        return res.status(403).json({
            message: 'Yetkisiz erişim. Sadece doktorlar reçete görüntüleyebilir.',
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
        console.error('Reçete alınırken hata oluştu:', error.code ?? error.name);
        return res.status(500).json({
            message: 'Reçete detayi alinamadi.',
        });
    }
});

router.delete('/:id', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Giriş yapmalısınız.',
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Bu işlem için doktor yetkisi gerekiyor.',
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

    console.error('Reçete silme hatası:', error.code ?? error.name);

    return res.status(500).json({
      message: 'Reçete silinemedi.',
    });
  }
});

router.put('/:id', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Giriş yapmalısınız.',
    });
  }
  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Bu işlem için doktor yetkisi gerekiyor.',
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
    console.error('Reçete güncellenirken hata oluştu:', error.code ?? error.name);
    return res.status(500).json({
      message: 'Reçete güncellenemedi.',
    });
  }
});

router.post('/:id/submit', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({
      message: 'Giriş yapmalısınız.',
    });
  }

  if (req.user.role !== 'doctor') {
    return res.status(403).json({
      message: 'Bu işlem için doktor yetkisi gerekiyor.',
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

    console.error('Reçete gönderme hatası:', error.code ?? error.name);

    return res.status(500).json({
      message: 'Reçete gönderilemedi.',
    });
  }
});

export default router;
