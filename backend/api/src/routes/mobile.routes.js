import { Router } from 'express';
import {
  beranda,
  daftar,
  daftarLatihan,
  gabungSesi,
  hasilLatihan,
  jawabLatihan,
  masuk,
  mulaiLatihan,
  peringkat,
  ubahFoto,
} from '../controllers/mobile.controller.js';
import { authSiswa } from '../middleware/authSiswa.js';

const router = Router();

router.post('/masuk', masuk);
router.post('/daftar', daftar);

router.use(authSiswa);
router.get('/beranda', beranda);
router.put('/foto', ubahFoto);
router.post('/sesi/gabung', gabungSesi);
router.get('/latihan', daftarLatihan);
router.post('/latihan/:kuisId/mulai', mulaiLatihan);
router.post('/latihan/percobaan/:id/jawab', jawabLatihan);
router.get('/latihan/percobaan/:id/hasil', hasilLatihan);
router.get('/peringkat', peringkat);

export default router;
