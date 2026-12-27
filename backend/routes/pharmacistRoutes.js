import {Router} from 'express';
import {requireRole} from '../middleware/requireRole.js';
import {sendError} from '../utils/httpError.js';
import {
    getWaitingPrescriptions,
    getPrescriptionForPharmacist,
    approvePrescription,
    fillPrescription
} from '../services/pharmacistService.js';

const router = Router();
router.use(requireRole('pharmacist'));

router.get('/', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    res.json(await getWaitingPrescriptions(search));
  } catch (error) {
    sendError(res, error);
  }
});

router.get('/:id', async (req,res)=> {
    try{
        res.json(await getPrescriptionForPharmacist(Number(req.params.id)));
    } catch (error) {
        sendError(res, error);
    }
});

router.post('/:id/approve', async (req,res)=> {
    try{
        res.json(await approvePrescription(Number(req.params.id)));
    } catch (error) {
        sendError(res, error);
    }
});

router.post('/:id/fill', async (req, res) => {
  try {
    res.json(await fillPrescription(req.user.id, Number(req.params.id)));
  } catch (error) {
    sendError(res, error);
  }
});

export default router;