import * as Kelas from '../models/kelas.model.js';
import { buatToken } from '../utils/token.js';

function parseId(raw) {
  if (!/^\d+$/.test(String(raw ?? ''))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function daftarKelas(req, res, next) {
  try {
    const daftar = await Kelas.cariSemuaByGuru(req.guru.id);
    return res.json({
      data: daftar,
      pesan: 'Daftar kelas berhasil dimuat',
    });
  } catch (err) {
    return next(err);
  }
}

export async function buatKelas(req, res, next) {
  try {
    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const tahunAjaran =
      typeof req.body?.tahun_ajaran === 'string'
        ? req.body.tahun_ajaran.trim()
        : '';

    if (!nama || !tahunAjaran) {
      return res.status(400).json({
        data: null,
        pesan: 'Nama kelas dan tahun ajaran wajib diisi',
      });
    }

    if (nama.length > 40) {
      return res.status(400).json({
        data: null,
        pesan: 'Nama kelas maksimal 40 karakter',
      });
    }

    if (tahunAjaran.length > 20) {
      return res.status(400).json({
        data: null,
        pesan: 'Tahun ajaran maksimal 20 karakter',
      });
    }

    const kelasBaru = await Kelas.simpan({
      guruId: req.guru.id,
      nama,
      tahunAjaran,
    });

    return res.status(201).json({
      data: kelasBaru,
      pesan: 'Kelas berhasil dibuat',
    });
  } catch (err) {
    return next(err);
  }
}

export async function ubahKelas(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: 'ID kelas tidak valid',
      });
    }

    const existing = await Kelas.cariById(id);
    if (!existing) {
      return res.status(404).json({
        data: null,
        pesan: 'Kelas tidak ditemukan',
      });
    }

    if (existing.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    const nama = typeof req.body?.nama === 'string' ? req.body.nama.trim() : '';
    const tahunAjaran =
      typeof req.body?.tahun_ajaran === 'string'
        ? req.body.tahun_ajaran.trim()
        : '';

    if (!nama || !tahunAjaran) {
      return res.status(400).json({
        data: null,
        pesan: 'Nama kelas dan tahun ajaran wajib diisi',
      });
    }

    if (nama.length > 40) {
      return res.status(400).json({
        data: null,
        pesan: 'Nama kelas maksimal 40 karakter',
      });
    }

    if (tahunAjaran.length > 20) {
      return res.status(400).json({
        data: null,
        pesan: 'Tahun ajaran maksimal 20 karakter',
      });
    }

    const kelasDiubah = await Kelas.ubah(id, { nama, tahunAjaran });
    return res.json({
      data: kelasDiubah,
      pesan: 'Kelas berhasil diperbarui',
    });
  } catch (err) {
    return next(err);
  }
}

export async function hapusKelas(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: 'ID kelas tidak valid',
      });
    }

    const existing = await Kelas.cariById(id);
    if (!existing) {
      return res.status(404).json({
        data: null,
        pesan: 'Kelas tidak ditemukan',
      });
    }

    if (existing.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    await Kelas.hapus(id);
    return res.json({
      data: { id },
      pesan: 'Kelas berhasil dihapus',
    });
  } catch (err) {
    return next(err);
  }
}

export async function qrGabung(req, res, next) {
  try {
    const id = parseId(req.params.id);
    const kelas = id ? await Kelas.cariById(id) : null;
    if (!kelas || Number(kelas.guru_id) !== Number(req.guru.id)) {
      return res.status(404).json({ data: null, pesan: 'Kelas tidak ditemukan' });
    }
    const berlakuDetik = 5 * 60;
    const token = buatToken({ peran: 'qr-gabung', kelasId: kelas.id, kodeKelas: kelas.kode_gabung }, berlakuDetik);
    return res.json({
      data: { token, kodeKelas: kelas.kode_gabung, berlakuDetik, kedaluwarsaPada: Date.now() + berlakuDetik * 1000 },
      pesan: 'QR gabung berlaku 5 menit',
    });
  } catch (err) {
    return next(err);
  }
}
