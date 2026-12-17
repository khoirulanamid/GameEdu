import { HttpError } from '../utils/httpError.js';
import { verifikasiToken } from '../utils/token.js';

export function authProfil(req, res, next) {
  try {
    const header = req.get('authorization') || '';
    const [jenis, token] = header.split(' ');
    if (jenis !== 'Bearer' || !token) {
      throw new HttpError(401, 'Token wajib dikirim sebagai Authorization: Bearer <token>');
    }

    const payload = verifikasiToken(token);
    if (!['guru', 'admin'].includes(payload.peran)) {
      throw new HttpError(403, 'Token tidak punya akses ke endpoint profil akun');
    }

    req.auth = payload;
    req.guru = { id: payload.sub };
    return next();
  } catch (error) {
    return next(error);
  }
}
