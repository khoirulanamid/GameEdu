import { Router } from 'express';
import * as authGuruModule from '../middleware/authGuru.js';
import {
  buatSoal,
  imporSoal,
  ubahSoal,
  hapusSoal,
  hapusSoalMassal,
} from '../controllers/soal.controller.js';

const authGuru = authGuruModule.default ?? authGuruModule.authGuru;
const router = Router();

router.use(authGuru);

router.post('/impor', imporSoal);
router.post('/hapus-massal', hapusSoalMassal);
router.post('/', buatSoal);
router.put('/:id', ubahSoal);
router.delete('/:id', hapusSoal);

export default router;
