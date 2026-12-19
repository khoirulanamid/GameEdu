import { Router } from 'express';
import {
  ambilProfil,
  buatKodePairingSementara,
  gantiPassword,
  hapusAkun,
  loginGuru,
  loginGuruSmartboard,
  pairingSmartboard,
  pengaturanSmartboard,
  statusKodePairingSementara,
  ubahAcakOpsi,
  ubahPreferensi,
  ubahFotoProfil,
  ubahProfil,
} from '../controllers/auth.controller.js';
import { authProfil } from '../middleware/authProfil.js';
import { wajibPeran } from '../middleware/auth.js';

const router = Router();

router.post('/login', loginGuru);
router.post('/pairing', pairingSmartboard);
router.post('/pairing-sementara', buatKodePairingSementara);
router.get('/pairing-sementara/:kode', statusKodePairingSementara);
router.post('/login-smartboard', loginGuruSmartboard);
router.get('/profil', authProfil, ambilProfil);
router.get('/pengaturan-smartboard', wajibPeran('smartboard'), pengaturanSmartboard);
router.put('/profil', authProfil, ubahProfil);
router.put('/foto-profil', authProfil, ubahFotoProfil);
router.put('/acak-opsi', authProfil, ubahAcakOpsi);
router.put('/preferensi', authProfil, ubahPreferensi);
router.put('/ganti-password', authProfil, gantiPassword);
router.delete('/akun', authProfil, hapusAkun);

export default router;
