import * as Kuis from '../models/kuis.model.js';
import * as Soal from '../models/soal.model.js';
import * as Opsi from '../models/opsi.model.js';

const STATUS_VALID = new Set(['draf', 'siap']);

function parsePositiveInt(raw) {
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function validasiKuisBody(body, fallbackStatus = 'draf') {
  const payload = body ?? {};
  const judul = typeof payload.judul === 'string' ? payload.judul.trim() : '';
  const mapel = typeof payload.mapel === 'string' ? payload.mapel.trim() : '';
  const bab = typeof payload.bab === 'string' ? payload.bab.trim() : '';
  const rawKelas = payload.kelas_sasaran ?? payload.kelasSasaran;
  const kelas_sasaran = typeof rawKelas === 'string' ? rawKelas.trim() : '';
  const rawStatus = payload.status;
  const status =
    rawStatus === undefined || rawStatus === null || rawStatus === ''
      ? fallbackStatus
      : String(rawStatus).trim();

  if (!judul) {
    return { error: 'Judul kuis wajib diisi' };
  }
  if (judul.length > 150) {
    return { error: 'Judul kuis maksimal 150 karakter' };
  }
  if (!mapel) {
    return { error: 'Mata pelajaran wajib diisi' };
  }
  if (mapel.length > 60) {
    return { error: 'Mata pelajaran maksimal 60 karakter' };
  }
  if (!bab) {
    return { error: 'Bab wajib diisi' };
  }
  if (bab.length > 60) {
    return { error: 'Bab maksimal 60 karakter' };
  }
  if (!kelas_sasaran) {
    return { error: 'Kelas sasaran wajib diisi' };
  }
  if (kelas_sasaran.length > 10) {
    return { error: 'Kelas sasaran maksimal 10 karakter' };
  }
  if (!STATUS_VALID.has(status)) {
    return { error: 'Status kuis harus bernilai draf atau siap' };
  }

  return {
    data: { judul, mapel, bab, kelas_sasaran, status },
  };
}

export async function daftarKuis(req, res, next) {
  try {
    const daftar = await Kuis.findAllByGuru(req.guru.id);
    return res.status(200).json({
      data: daftar,
      pesan: 'Daftar kuis berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function detailKuis(req, res, next) {
  try {
    const kuisId = parsePositiveInt(req.params.id);
    if (!kuisId) {
      return res.status(400).json({ data: null, pesan: 'ID kuis tidak valid' });
    }

    const kuis = await Kuis.findById(kuisId);
    if (!kuis) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    if (kuis.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kuis ini',
      });
    }

    const daftarSoal = await Soal.findByKuisId(kuisId);
    const semuaOpsi = await Opsi.findBySoalIds(daftarSoal.map((s) => s.id));

    const opsiPerSoal = new Map();
    for (const item of semuaOpsi) {
      if (!opsiPerSoal.has(item.soal_id)) {
        opsiPerSoal.set(item.soal_id, []);
      }
      opsiPerSoal.get(item.soal_id).push(item);
    }

    const soalDenganOpsi = daftarSoal.map((s) => ({
      ...s,
      pembahasan: s.pembahasan ?? '',
      opsi: opsiPerSoal.get(s.id) ?? [],
    }));

    return res.status(200).json({
      data: {
        ...kuis,
        soal: soalDenganOpsi,
      },
      pesan: 'Detail kuis berhasil diambil',
    });
  } catch (error) {
    return next(error);
  }
}

export async function buatKuis(req, res, next) {
  try {
    const hasil = validasiKuisBody(req.body, 'draf');
    if (hasil.error) {
      return res.status(400).json({ data: null, pesan: hasil.error });
    }

    const kuisBaru = await Kuis.create({
      guru_id: req.guru.id,
      ...hasil.data,
    });

    return res.status(201).json({
      data: {
        ...kuisBaru,
        jumlah_soal: 0,
        sebaran_bloom: { c1_c2: 0, c3: 0, c4_c6: 0 },
        sebaran_kesulitan: { mudah: 0, sedang: 0, sulit: 0 },
      },
      pesan: 'Kuis tersimpan',
    });
  } catch (error) {
    return next(error);
  }
}

export async function ubahKuis(req, res, next) {
  try {
    const kuisId = parsePositiveInt(req.params.id);
    if (!kuisId) {
      return res.status(400).json({ data: null, pesan: 'ID kuis tidak valid' });
    }

    const kuisLama = await Kuis.findById(kuisId);
    if (!kuisLama) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    if (kuisLama.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kuis ini',
      });
    }

    const hasil = validasiKuisBody(req.body, kuisLama.status);
    if (hasil.error) {
      return res.status(400).json({ data: null, pesan: hasil.error });
    }

    const kuisTerbaru = await Kuis.updateById(kuisId, hasil.data);
    return res.status(200).json({
      data: kuisTerbaru,
      pesan: 'Kuis diperbarui',
    });
  } catch (error) {
    return next(error);
  }
}

export async function hapusKuis(req, res, next) {
  try {
    const kuisId = parsePositiveInt(req.params.id);
    if (!kuisId) {
      return res.status(400).json({ data: null, pesan: 'ID kuis tidak valid' });
    }

    const kuisLama = await Kuis.findById(kuisId);
    if (!kuisLama) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    if (kuisLama.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kuis ini',
      });
    }

    await Soal.withTransaction(async (conn) => {
      await Opsi.deleteByKuisId(kuisId, conn);
      await Soal.deleteByKuisId(kuisId, conn);
      await Kuis.deleteById(kuisId, conn);
    });

    return res.status(200).json({
      data: { id: kuisId },
      pesan: 'Kuis dihapus',
    });
  } catch (error) {
    return next(error);
  }
}
