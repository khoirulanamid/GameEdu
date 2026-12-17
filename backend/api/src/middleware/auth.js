import { HttpError } from '../utils/httpError.js';
import { verifikasiToken } from '../utils/token.js';

export function wajibPeran(peran) {
  return (req, res, next) => {
    try {
      const header = req.get('authorization') || '';
      const [jenis, token] = header.split(' ');
      if (jenis !== 'Bearer' || !token) {
        throw new HttpError(401, 'Token wajib dikirim sebagai Authorization: Bearer <token>');
      }

      const payload = verifikasiToken(token);
      if (payload.peran !== peran) {
        throw new HttpError(403, peran === 'admin' ? 'Akses khusus admin' : 'Token tidak punya akses ke endpoint ini');
      }

      req.auth = payload;
      if (peran === 'guru') req.guru = { id: payload.sub, peran: payload.peran };
      if (peran === 'admin') req.admin = { id: payload.sub, peran: payload.peran };
      if (peran === 'siswa') req.siswa = { id: payload.sub };
      if (peran === 'smartboard') req.smartboard = { id: payload.sub };
      return next();
    } catch (error) {
      return next(error);
    }
  };
}
