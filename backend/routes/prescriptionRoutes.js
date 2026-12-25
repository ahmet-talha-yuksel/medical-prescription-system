/*
 * HTTP endpoints for doctors: /api/prescriptions
 *   GET    /             -> list my prescriptions
 *   POST   /             -> create a draft
 *   GET    /:id          -> details of one prescription
 *   PUT    /:id          -> update a draft
 *   DELETE /:id          -> delete a draft
 *   POST   /:id/submit   -> send a draft to the pharmacy
 *
 * Each route: 1) checks sign-in (401) and doctor role (403),
 *             2) calls the service, 3) turns errors into HTTP answers.
 * req.user is set by the auth middleware (Person 3).
 */
import {Router} from 'express';
import {createDraftPrescription, getPrescriptionsByDoctor, getPrescriptionById, deleteDraftPrescription,updateDraftPrescription,submitPrescription} from '../services/prescriptionService.js';

const router = Router();

// List my prescriptions (Screen 3)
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

// Create a new draft (Screen 4)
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

// Details of one prescription (Screen 5)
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

// Delete a draft. Returns 204 (no content) on success.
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

// Update a draft (edit mode of Screen 4)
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

// Send a draft to the pharmacy (status: draft -> pending)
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
