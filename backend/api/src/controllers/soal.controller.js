import * as Kuis from '../models/kuis.model.js';
import * as Soal from '../models/soal.model.js';
import * as Opsi from '../models/opsi.model.js';

const TIPE_VALID = new Set(['pilihan_ganda', 'benar_salah', 'isian']);
const BLOOM_VALID = new Set(['C1', 'C2', 'C3', 'C4', 'C5', 'C6']);
const KESULITAN_VALID = new Set(['mudah', 'sedang', 'sulit']);
const HURUF_PILIHAN_GANDA = ['A', 'B', 'C', 'D'];
const HURUF_BENAR_SALAH = ['A', 'B'];

function parsePositiveInt(raw) {
  const str = String(raw ?? '').trim();
  if (!/^\d+$/.test(str)) return null;
  const num = Number(str);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

function normalisasiOpsi(item) {
  const rawKunci = item?.is_kunci ?? item?.isKunci ?? item?.kunci;
  return {
    huruf: String(item?.huruf ?? '').trim().toUpperCase(),
    teks: typeof item?.teks === 'string' ? item.teks.trim() : '',
    is_kunci:
      rawKunci === true ||
      rawKunci === 1 ||
      rawKunci === '1' ||
      rawKunci === 'true',
  };
}

function validasiOpsiPilihan(rawOpsi, hurufWajib, pesanJumlah) {
  if (!Array.isArray(rawOpsi) || rawOpsi.length !== hurufWajib.length) {
    return { error: pesanJumlah };
  }

  const normalized = rawOpsi.map(normalisasiOpsi);
  const hurufSet = new Set();

  for (const item of normalized) {
    if (!hurufWajib.includes(item.huruf)) {
      return {
        error: `Huruf opsi harus berupa ${hurufWajib.join(', ')}`,
      };
    }
    if (hurufSet.has(item.huruf)) {
      return { error: `Huruf opsi ${item.huruf} tidak boleh duplikat` };
    }
    hurufSet.add(item.huruf);

    if (!item.teks) {
      return { error: `Teks opsi ${item.huruf} wajib diisi` };
    }
    if (item.teks.length > 255) {
      return { error: `Teks opsi ${item.huruf} maksimal 255 karakter` };
    }
  }

  const jumlahKunci = normalized.filter((item) => item.is_kunci).length;
  if (jumlahKunci !== 1) {
    return { error: 'Harus ada tepat satu kunci jawaban' };
  }

  normalized.sort(
    (a, b) => hurufWajib.indexOf(a.huruf) - hurufWajib.indexOf(b.huruf),
  );
  return { opsiList: normalized };
}

function validasiOpsiIsian(payload) {
  if (Array.isArray(payload.opsi)) {
    if (payload.opsi.length !== 1) {
      return {
        error: 'Soal isian harus memiliki tepat satu opsi kunci jawaban',
      };
    }
    const item = normalisasiOpsi(payload.opsi[0]);
    if (!item.teks) {
      return { error: 'Jawaban benar untuk soal isian wajib diisi' };
    }
    if (item.teks.length > 255) {
      return { error: 'Jawaban isian maksimal 255 karakter' };
    }
    if (!item.is_kunci) {
      return { error: 'Harus ada tepat satu kunci jawaban' };
    }
    return {
      opsiList: [{ huruf: 'A', teks: item.teks, is_kunci: true }],
    };
  }

  const rawJawaban =
    payload.jawaban_isian ?? payload.jawabanTeks ?? payload.jawabanBenar;
  const teksJawaban = typeof rawJawaban === 'string' ? rawJawaban.trim() : '';
  if (!teksJawaban) {
    return { error: 'Jawaban benar untuk soal isian wajib diisi' };
  }
  if (teksJawaban.length > 255) {
    return { error: 'Jawaban isian maksimal 255 karakter' };
  }

  return {
    opsiList: [{ huruf: 'A', teks: teksJawaban, is_kunci: true }],
  };
}

function validasiSoalBody(body, fallbackKuisId = null) {
  const payload = body ?? {};
  const rawKuisId = payload.kuis_id ?? payload.kuisId ?? fallbackKuisId;
  const kuis_id = parsePositiveInt(rawKuisId);
  if (!kuis_id) {
    return { error: 'Kuis wajib dipilih dengan ID yang valid' };
  }

  const tipe = typeof payload.tipe === 'string' ? payload.tipe.trim() : '';
  if (!TIPE_VALID.has(tipe)) {
    return {
      error: 'Tipe soal harus berupa pilihan_ganda, benar_salah, atau isian',
    };
  }

  const teks = typeof payload.teks === 'string' ? payload.teks.trim() : '';
  if (!teks) {
    return { error: 'Teks soal wajib diisi' };
  }

  const bloom = typeof payload.bloom === 'string' ? payload.bloom.trim() : '';
  if (!BLOOM_VALID.has(bloom)) {
    return { error: 'Level Bloom harus berada di rentang C1 sampai C6' };
  }

  const kesulitan =
    typeof payload.kesulitan === 'string' ? payload.kesulitan.trim() : '';
  if (!KESULITAN_VALID.has(kesulitan)) {
    return { error: 'Kesulitan harus berupa mudah, sedang, atau sulit' };
  }

  const rawDurasi = payload.durasi_detik ?? payload.durasiDetik;
  const durasi_detik = parsePositiveInt(rawDurasi);
  if (!durasi_detik || durasi_detik < 5 || durasi_detik > 600) {
    return { error: 'Durasi detik harus bilangan bulat antara 5 sampai 600' };
  }

  if (
    payload.pembahasan !== undefined &&
    payload.pembahasan !== null &&
    typeof payload.pembahasan !== 'string'
  ) {
    return { error: 'Pembahasan harus berupa teks' };
  }
  const pembahasan =
    typeof payload.pembahasan === 'string' ? payload.pembahasan.trim() : '';
  const petunjuk = typeof payload.petunjuk === 'string' ? payload.petunjuk.trim() : '';

  let hasilOpsi;
  if (tipe === 'pilihan_ganda') {
    hasilOpsi = validasiOpsiPilihan(
      payload.opsi,
      HURUF_PILIHAN_GANDA,
      'Pilihan ganda harus memiliki tepat 4 opsi (A-D)',
    );
  } else if (tipe === 'benar_salah') {
    hasilOpsi = validasiOpsiPilihan(
      payload.opsi,
      HURUF_BENAR_SALAH,
      'Benar-salah harus memiliki tepat 2 opsi (A dan B)',
    );
  } else {
    hasilOpsi = validasiOpsiIsian(payload);
  }

  if (hasilOpsi.error) {
    return { error: hasilOpsi.error };
  }

  return {
    soalData: {
      kuis_id,
      tipe,
      teks,
      bloom,
      kesulitan,
      durasi_detik,
      pembahasan,
      petunjuk,
    },
    opsiList: hasilOpsi.opsiList,
  };
}

export async function imporSoal(req, res, next) {
  try {
    const kuis_id = parsePositiveInt(req.body?.kuis_id ?? req.body?.kuisId);
    const daftar = Array.isArray(req.body?.daftar) ? req.body.daftar : [];
    if (!kuis_id) return res.status(400).json({ data: null, pesan: 'Kuis wajib dipilih' });
    if (daftar.length === 0) return res.status(400).json({ data: null, pesan: 'Tidak ada soal untuk diimpor' });
    if (daftar.length > 200) return res.status(400).json({ data: null, pesan: 'Sekali impor maksimal 200 soal' });
    const kuis = await Kuis.findById(kuis_id);
    if (!kuis) return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    if (kuis.guru_id !== req.guru.id) return res.status(403).json({ data: null, pesan: 'Anda tidak memiliki akses ke kuis ini' });
    const tervalidasi = [];
    for (let i = 0; i < daftar.length; i += 1) {
      const valid = validasiSoalBody({ ...daftar[i], kuis_id });
      if (valid.error) return res.status(400).json({ data: null, pesan: `Baris ${i + 2}: ${valid.error}` });
      tervalidasi.push(valid);
    }
    const hasil = await Soal.withTransaction(async (conn) => {
      const tersimpan = [];
      for (const valid of tervalidasi) {
        const soalBaru = await Soal.create(valid.soalData, conn);
        await Opsi.createMany(soalBaru.id, valid.opsiList, conn);
        tersimpan.push(soalBaru.id);
      }
      return tersimpan;
    });
    return res.status(201).json({ data: { jumlah: hasil.length, ids: hasil }, pesan: `${hasil.length} soal berhasil diimpor` });
  } catch (error) {
    return next(error);
  }
}

export async function buatSoal(req, res, next) {
  try {
    const valid = validasiSoalBody(req.body);
    if (valid.error) {
      return res.status(400).json({ data: null, pesan: valid.error });
    }

    const kuis = await Kuis.findById(valid.soalData.kuis_id);
    if (!kuis) {
      return res.status(404).json({ data: null, pesan: 'Kuis tidak ditemukan' });
    }
    if (kuis.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke kuis ini',
      });
    }

    const hasil = await Soal.withTransaction(async (conn) => {
      const soalBaru = await Soal.create(valid.soalData, conn);
      const opsiTersimpan = await Opsi.createMany(
        soalBaru.id,
        valid.opsiList,
        conn,
      );
      return {
        ...soalBaru,
        pembahasan: soalBaru.pembahasan ?? '',
        petunjuk: soalBaru.petunjuk ?? '',
        opsi: opsiTersimpan,
      };
    });

    return res.status(201).json({
      data: hasil,
      pesan: 'Soal tersimpan',
    });
  } catch (error) {
    return next(error);
  }
}

export async function ubahSoal(req, res, next) {
  try {
    const soalId = parsePositiveInt(req.params.id);
    if (!soalId) {
      return res.status(400).json({ data: null, pesan: 'ID soal tidak valid' });
    }

    const soalLama = await Soal.findWithGuruById(soalId);
    if (!soalLama) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    if (soalLama.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke soal ini',
      });
    }

    const valid = validasiSoalBody(req.body, soalLama.kuis_id);
    if (valid.error) {
      return res.status(400).json({ data: null, pesan: valid.error });
    }

    if (valid.soalData.kuis_id !== soalLama.kuis_id) {
      const kuisTujuan = await Kuis.findById(valid.soalData.kuis_id);
      if (!kuisTujuan) {
        return res.status(404).json({
          data: null,
          pesan: 'Kuis tujuan tidak ditemukan',
        });
      }
      if (kuisTujuan.guru_id !== req.guru.id) {
        return res.status(403).json({
          data: null,
          pesan: 'Anda tidak memiliki akses ke kuis tujuan',
        });
      }
    }

    const hasil = await Soal.withTransaction(async (conn) => {
      const soalUpdate = await Soal.updateById(soalId, valid.soalData, conn);
      await Opsi.deleteBySoalId(soalId, conn);
      const opsiUpdate = await Opsi.createMany(soalId, valid.opsiList, conn);
      return {
        ...soalUpdate,
        pembahasan: soalUpdate.pembahasan ?? '',
        petunjuk: soalUpdate.petunjuk ?? '',
        opsi: opsiUpdate,
      };
    });

    return res.status(200).json({
      data: hasil,
      pesan: 'Soal diperbarui',
    });
  } catch (error) {
    return next(error);
  }
}

export async function hapusSoalMassal(req, res, next) {
  try {
    const ids = Array.isArray(req.body?.ids) ? [...new Set(req.body.ids.map(parsePositiveInt).filter(Boolean))] : [];
    if (ids.length === 0) return res.status(400).json({ data: null, pesan: 'Tidak ada soal dipilih' });
    if (ids.length > 500) return res.status(400).json({ data: null, pesan: 'Sekali hapus maksimal 500 soal' });
    for (const id of ids) {
      const soal = await Soal.findWithGuruById(id);
      if (!soal) return res.status(404).json({ data: null, pesan: 'Ada soal yang tidak ditemukan' });
      if (soal.guru_id !== req.guru.id) return res.status(403).json({ data: null, pesan: 'Anda tidak memiliki akses ke soal ini' });
    }
    await Soal.withTransaction(async (conn) => {
      for (const id of ids) {
        await Opsi.deleteBySoalId(id, conn);
        await Soal.deleteById(id, conn);
      }
    });
    return res.status(200).json({ data: { jumlah: ids.length }, pesan: `${ids.length} soal dihapus` });
  } catch (error) {
    return next(error);
  }
}

export async function hapusSoal(req, res, next) {
  try {
    const soalId = parsePositiveInt(req.params.id);
    if (!soalId) {
      return res.status(400).json({ data: null, pesan: 'ID soal tidak valid' });
    }

    const soalLama = await Soal.findWithGuruById(soalId);
    if (!soalLama) {
      return res.status(404).json({ data: null, pesan: 'Soal tidak ditemukan' });
    }
    if (soalLama.guru_id !== req.guru.id) {
      return res.status(403).json({
        data: null,
        pesan: 'Anda tidak memiliki akses ke soal ini',
      });
    }

    await Soal.withTransaction(async (conn) => {
      await Opsi.deleteBySoalId(soalId, conn);
      await Soal.deleteById(soalId, conn);
    });

    return res.status(200).json({
      data: { id: soalId },
      pesan: 'Soal dihapus',
    });
  } catch (error) {
    return next(error);
  }
}
