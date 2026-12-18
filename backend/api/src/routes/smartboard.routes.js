import { Router } from 'express';
import { daftarSmartboard, putuskanSmartboard, tambahSmartboard } from '../controllers/smartboard.controller.js';
import { authGuru } from '../middleware/authGuru.js';

const router = Router();
router.use(authGuru);
router.get('/', daftarSmartboard);
router.post('/', tambahSmartboard);
router.delete('/:id', putuskanSmartboard);
export default router;
