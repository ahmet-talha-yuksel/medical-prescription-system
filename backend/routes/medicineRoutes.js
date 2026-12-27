import {Router} from 'express';
import {requireRole} from '../middleware/requireRole.js';
import{sendError} from '../utils/httpError.js';
import { getSettings } from '../services/adminService.js';

import{
  searchMedicines,
  getMedicineById,
  createMedicine,
  updateMedicine,
  deleteMedicine
} from '../services/medicineService.js';

const router = Router();
const canEdit = requireRole('pharmacist','admin');

router.get('/',requireRole('pharmacist','admin','doctor'), async (req,res)=> {
  try{
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    res.json(await searchMedicines(search));
  } catch (error) {
    sendError(res, error);
  }
});

// Sistem genelindeki düşük stok eşiğini getirir.
router.get('/settings', canEdit, async (req, res) => {
  try {
    res.json(await getSettings());
  } catch (error) {
    sendError(res, error);
  }
});

router.get('/:id',canEdit, async (req,res)=> {
  try{
    res.json(await getMedicineById(req.params.id));
  } catch (error) {
    sendError(res, error);
  }
});

router.post('/',canEdit, async (req,res)=> {
  try{
    res.status(201).json(await createMedicine(req.user.id, req.body ?? {}));
  } catch (error) {
    sendError(res, error);
  }
});

router.put('/:id', canEdit, async(req,res)=> {
  try{
    res.json(await updateMedicine(req.user.id, req.params.id, req.body ?? {}));
  } catch (error) {
    sendError(res, error);
  }
});

router.delete('/:id', requireRole('admin')  , async(req,res)=> {
  try{
    await deleteMedicine(Number(req.params.id));
    res.status(204).send();
  } catch (error) {
    sendError(res, error);
  }
});

export default router;