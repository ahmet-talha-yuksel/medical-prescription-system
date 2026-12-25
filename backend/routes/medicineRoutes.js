import { Router } from 'express';
import { searchMedicines } from '../services/medicineService.js';

/*
 * GET /api/medicines?search=...
 * Used by the medicine search box in the prescription form.
 * Any signed-in user can search. (Medicine add/edit/delete is Person 2's part.)
 */
const router = Router();

router.get('/', async (req, res) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Please sign in.' });
  }
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    return res.status(200).json(await searchMedicines(search));
  } catch (error) {
    console.error('Error searching medicines:', error.code ?? error.name);
    return res.status(500).json({ message: 'Could not load medicines.' });
  }
});

export default router;