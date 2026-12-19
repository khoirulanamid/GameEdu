import { Router } from 'express';
import * as authGuruModule from '../middleware/authGuru.js';
import {
  buatKelas,
  daftarKelas,
  hapusKelas,
  qrGabung,
  ubahKelas,
} from '../controllers/kelas.controller.js';
import {
  daftarSiswaByKelas,
  tambahSiswa,
} from '../controllers/siswa.controller.js';

const authGuru = authGuruModule.default ?? authGuruModule.authGuru;
const router = Router();

router.use(authGuru);

router.get('/', daftarKelas);
router.post('/', buatKelas);
router.put('/:id', ubahKelas);
router.delete('/:id', hapusKelas);

router.get('/:id/qr-gabung', qrGabung);
router.get('/:id/siswa', daftarSiswaByKelas);
router.post('/:id/siswa', tambahSiswa);

export default router;
