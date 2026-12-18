import { randomInt } from 'node:crypto';
import * as Smartboard from '../models/smartboard.model.js';
import { HttpError } from '../utils/httpError.js';
import { ambilPairingSementara, selesaikanPairingSementara } from '../utils/pairingSementara.js';
import { buatToken } from '../utils/token.js';

function format(item) {
  return {
    id: item.id,
    nama: item.nama,
    kodePairing: item.kode_pairing,
    terakhirAktif: item.terakhir_aktif,
  };
}

export async function daftarSmartboard(req, res, next) {
  try {
    const daftar = await Smartboard.daftarSmartboardGuru(req.guru.id);
    return res.json({ data: daftar.map(format), pesan: 'Daftar smartboard berhasil diambil' });
  } catch (error) { return next(error); }
}

export async function tambahSmartboard(req, res, next) {
  try {
    const kodeInput = String(req.body?.kodePairing || '').trim().toUpperCase();
    if (kodeInput) {
      if (!/^[A-Z0-9-]{4,10}$/.test(kodeInput)) {
        throw new HttpError(400, 'Kode smartboard harus 4 sampai 10 karakter huruf, angka, atau tanda hubung');
      }
      const sementara = ambilPairingSementara(kodeInput);
      if (sementara && sementara.kedaluwarsa >= Date.now() && !sementara.token) {
        const item = await Smartboard.buatSmartboardGuru({
          guruId: req.guru.id,
          nama: 'Smartboard ruang kelas',
          kodePairing: `SB-${randomInt(1000, 10000)}`,
        });
        const token = buatToken({ sub: item.id, peran: 'smartboard', guruId: req.guru.id }, 12 * 60 * 60);
        selesaikanPairingSementara(kodeInput, token, { id: item.id, guruId: req.guru.id, nama: item.nama, terakhirAktif: item.terakhir_aktif });
        return res.status(201).json({ data: format(item), pesan: 'Smartboard berhasil dihubungkan' });
      }
      const sudahAda = await Smartboard.cariSmartboardDariKode(kodeInput);
      if (sudahAda) {
        if (Number(sudahAda.guru_id) === Number(req.guru.id)) {
          return res.json({ data: format(sudahAda), pesan: 'Smartboard sudah terhubung ke akun ini' });
        }
        throw new HttpError(409, 'Kode smartboard sudah terhubung ke akun guru lain');
      }
      const item = await Smartboard.buatSmartboardGuru({
        guruId: req.guru.id,
        nama: `Smartboard ${kodeInput}`,
        kodePairing: kodeInput,
      });
      return res.status(201).json({ data: format(item), pesan: 'Smartboard berhasil dihubungkan' });
    }

    const nama = String(req.body?.nama || '').trim();
    if (!nama) throw new HttpError(400, 'Kode smartboard wajib diisi');
    if (nama.length > 80) throw new HttpError(400, 'Nama smartboard maksimal 80 karakter');
    for (let percobaan = 0; percobaan < 20; percobaan += 1) {
      const kodePairing = `SB-${randomInt(1000, 10000)}`;
      try {
        const item = await Smartboard.buatSmartboardGuru({ guruId: req.guru.id, nama, kodePairing });
        return res.status(201).json({ data: format(item), pesan: 'Smartboard berhasil ditambahkan' });
      } catch (error) {
        if (error?.code !== 'ER_DUP_ENTRY') throw error;
      }
    }
    throw new HttpError(500, 'Gagal membuat kode pairing unik');
  } catch (error) { return next(error); }
}

export async function putuskanSmartboard(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'ID smartboard tidak valid');
    const terhapus = await Smartboard.hapusSmartboardGuru(req.guru.id, id);
    if (!terhapus) throw new HttpError(404, 'Smartboard tidak ditemukan');
    return res.json({ data: { id }, pesan: 'Smartboard berhasil diputuskan' });
  } catch (error) { return next(error); }
}
