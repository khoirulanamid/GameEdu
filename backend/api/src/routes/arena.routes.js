import { Router } from 'express';
import { daftarSesiArena, detailSesiArena } from '../controllers/arena.controller.js';
import { wajibPeran } from '../middleware/auth.js';

const router = Router();

router.use(wajibPeran('smartboard'));
router.get('/sesi', daftarSesiArena);
router.get('/sesi/:id', detailSesiArena);

export default router;
