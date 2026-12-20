import { Router } from 'express';
import * as authGuruModule from '../middleware/authGuru.js';
import { rekapKelas, riwayatPermainan } from '../controllers/laporan.controller.js';

const authGuru = authGuruModule.default ?? authGuruModule.authGuru;
const router = Router();

router.use(authGuru);

router.get('/riwayat', riwayatPermainan);
router.get('/kelas/:id', rekapKelas);

export default router;
