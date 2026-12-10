import * as Kelas from '../models/kelas.model.js';
import * as Siswa from '../models/siswa.model.js';

const TIM_VALID = ['A', 'B', 'C', 'D'];

function parseId(raw) {
  if (!/^\d+$/.test(String(raw ?? ''))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function validasiInputSiswa(body) {
  const nama = typeof body?.nama === 'string' ? body.nama.trim() : '';
  const nis = typeof body?.nis === 'string' ? body.nis.trim() : '';
  const timRaw =
    body?.tim_default === undefined || body?.tim_default === null
      ? 'A'
      : String(body.tim_default).trim().toUpperCase();

  if (!nama || !nis) {
    return { error: 'Nama siswa dan NIS wajib diisi' };
  }
  if (nama.length > 100) {
    return { error: 'Nama siswa maksimal 100 karakter' };
  }
  if (nis.length > 20) {
    return { error: 'NIS maksimal 20 karakter' };
  }
  if (!TIM_VALID.includes(timRaw)) {
    return { error: 'tim_default hanya boleh bernilai A, B, C, atau D' };
  }

  return { nama, nis, timDefault: timRaw };
}

export async function daftarSiswaByKelas(req, res, next) {
  try {
    const kelasId = parseId(req.params.id);
    if (!kelasId) {
      return res.status(400).json({
        data: null,
        pesan: 'ID kelas tidak valid',
      });
    }

    const kelas = await Kelas.cariById(kelasId);
    if (!kelas) {
      return res.status(404).json({
        data: null,
        pesan: 'Kelas tidak ditemukan',
      });
    }

    if (kelas.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    const daftar = await Siswa.cariSemuaByKelas(kelasId);
    return res.json({
      data: daftar,
      pesan: 'Daftar siswa berhasil dimuat',
    });
  } catch (err) {
    return next(err);
  }
}

export async function tambahSiswa(req, res, next) {
  try {
    const kelasId = parseId(req.params.id);
    if (!kelasId) {
      return res.status(400).json({
        data: null,
        pesan: 'ID kelas tidak valid',
      });
    }

    const kelas = await Kelas.cariById(kelasId);
    if (!kelas) {
      return res.status(404).json({
        data: null,
        pesan: 'Kelas tidak ditemukan',
      });
    }

    if (kelas.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kelas ini',
      });
    }

    const hasil = validasiInputSiswa(req.body);
    if (hasil.error) {
      return res.status(400).json({
        data: null,
        pesan: hasil.error,
      });
    }

    const duplikat = await Siswa.cariDuplikatNis(kelasId, hasil.nis);
    if (duplikat) {
      return res.status(409).json({
        data: null,
        pesan: 'NIS sudah terdaftar di kelas ini',
      });
    }

    const siswaBaru = await Siswa.simpan({
      kelasId,
      nama: hasil.nama,
      nis: hasil.nis,
      timDefault: hasil.timDefault,
    });

    return res.status(201).json({
      data: siswaBaru,
      pesan: 'Siswa berhasil ditambahkan',
    });
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        data: null,
        pesan: 'NIS sudah terdaftar di kelas ini',
      });
    }
    return next(err);
  }
}

export async function ubahSiswa(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: 'ID siswa tidak valid',
      });
    }

    const existing = await Siswa.cariByIdDenganKelas(id);
    if (!existing) {
      return res.status(404).json({
        data: null,
        pesan: 'Siswa tidak ditemukan',
      });
    }

    if (existing.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke siswa ini',
      });
    }

    const hasil = validasiInputSiswa(req.body);
    if (hasil.error) {
      return res.status(400).json({
        data: null,
        pesan: hasil.error,
      });
    }

    const duplikat = await Siswa.cariDuplikatNis(
      existing.kelas_id,
      hasil.nis,
      id,
    );
    if (duplikat) {
      return res.status(409).json({
        data: null,
        pesan: 'NIS sudah terdaftar di kelas ini',
      });
    }

    const siswaDiubah = await Siswa.ubah(id, {
      nama: hasil.nama,
      nis: hasil.nis,
      timDefault: hasil.timDefault,
    });

    return res.json({
      data: siswaDiubah,
      pesan: 'Data siswa berhasil diperbarui',
    });
  } catch (err) {
    if (err?.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        data: null,
        pesan: 'NIS sudah terdaftar di kelas ini',
      });
    }
    return next(err);
  }
}

export async function hapusSiswa(req, res, next) {
  try {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({
        data: null,
        pesan: 'ID siswa tidak valid',
      });
    }

    const existing = await Siswa.cariByIdDenganKelas(id);
    if (!existing) {
      return res.status(404).json({
        data: null,
        pesan: 'Siswa tidak ditemukan',
      });
    }

    if (existing.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke siswa ini',
      });
    }

    await Siswa.hapus(id);
    return res.json({
      data: { id },
      pesan: 'Siswa berhasil dihapus',
    });
  } catch (err) {
    return next(err);
  }
}
