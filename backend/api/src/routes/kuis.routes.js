import { Router } from 'express';
import * as authGuruModule from '../middleware/authGuru.js';
import {
  daftarKuis,
  detailKuis,
  buatKuis,
  ubahKuis,
  hapusKuis,
} from '../controllers/kuis.controller.js';

const authGuru = authGuruModule.default ?? authGuruModule.authGuru;
const router = Router();

router.use(authGuru);

router.get('/', daftarKuis);
router.post('/', buatKuis);
router.get('/:id', detailKuis);
router.put('/:id', ubahKuis);
router.delete('/:id', hapusKuis);

export default router;
