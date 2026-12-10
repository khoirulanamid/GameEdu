import { Router } from 'express';
import { loginGuru, pairingSmartboard } from '../controllers/auth.controller.js';

const router = Router();

router.post('/login', loginGuru);
router.post('/pairing', pairingSmartboard);

export default router;
