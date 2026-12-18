import { Router } from 'express';
import {
  daftarGuruAdmin,
  resetPasswordGuruAdmin,
  riwayatGuruAdmin,
  tambahGuruAdmin,
  ubahGuruAdmin,
  ubahStatusGuruAdmin,
} from '../controllers/admin-guru.controller.js';
import { authAdmin } from '../middleware/authAdmin.js';

const router = Router();

router.use(authAdmin);
router.get('/', daftarGuruAdmin);
router.get('/riwayat', riwayatGuruAdmin);
router.post('/', tambahGuruAdmin);
router.put('/:id', ubahGuruAdmin);
router.put('/:id/status', ubahStatusGuruAdmin);
router.put('/:id/reset-password', resetPasswordGuruAdmin);

export default router;
