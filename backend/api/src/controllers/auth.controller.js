import * as Guru from '../models/guru.model.js';
import * as Smartboard from '../models/smartboard.model.js';
import { HttpError } from '../utils/httpError.js';
import { cocokPassword } from '../utils/password.js';
import { buatToken } from '../utils/token.js';

export async function loginGuru(req, res, next) {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      throw new HttpError(400, 'Email dan kata sandi wajib diisi');
    }

    const guru = await Guru.cariGuruDariEmail(email);
    if (!guru || !cocokPassword(password, guru.password_hash)) {
      throw new HttpError(401, 'Email atau kata sandi salah');
    }
    if (guru.status !== 'aktif') {
      throw new HttpError(403, 'Akun dinonaktifkan, hubungi admin');
    }
    const peran = guru.peran === 'admin' ? 'admin' : 'guru';

    const token = buatToken({ sub: guru.id, peran, email: guru.email });
    return res.json({
      data: {
        token,
        guru: {
          id: guru.id,
          nama: guru.nama,
          email: guru.email,
          mapel: guru.mapel,
          sekolah: guru.sekolah,
          peran,
          status: guru.status,
        },
      },
      pesan: 'Berhasil masuk',
    });
  } catch (error) {
    return next(error);
  }
}

export async function pairingSmartboard(req, res, next) {
  try {
    const kodePairing = String(req.body?.kodePairing || '').trim().toUpperCase();
    if (!kodePairing) throw new HttpError(400, 'Kode pairing wajib diisi');

    const smartboard = await Smartboard.hubungkanSmartboard(kodePairing);
    if (!smartboard) throw new HttpError(404, 'Kode pairing tidak ditemukan');

    const token = buatToken(
      { sub: smartboard.id, peran: 'smartboard', guruId: smartboard.guru_id },
      12 * 60 * 60,
    );
    return res.json({
      data: {
        token,
        smartboard: {
          id: smartboard.id,
          guruId: smartboard.guru_id,
          nama: smartboard.nama,
          terakhirAktif: smartboard.terakhir_aktif,
        },
      },
      pesan: 'Smartboard berhasil terhubung',
    });
  } catch (error) {
    return next(error);
  }
}
