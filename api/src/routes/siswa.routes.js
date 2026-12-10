import { Router } from 'express';
import * as authGuruModule from '../middleware/authGuru.js';
import { hapusSiswa, ubahSiswa } from '../controllers/siswa.controller.js';

const authGuru = authGuruModule.default ?? authGuruModule.authGuru;
const router = Router();

router.use(authGuru);

router.put('/:id', ubahSiswa);
router.delete('/:id', hapusSiswa);

export default router;
