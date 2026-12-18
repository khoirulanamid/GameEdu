import { randomInt } from 'node:crypto';
import * as Smartboard from '../models/smartboard.model.js';
import { HttpError } from '../utils/httpError.js';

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
    const nama = String(req.body?.nama || '').trim();
    if (!nama) throw new HttpError(400, 'Nama smartboard wajib diisi');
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
