import * as Kelas from '../models/kelas.model.js';
import * as Laporan from '../models/laporan.model.js';

function parseId(raw) {
  if (!/^\d+$/.test(String(raw ?? ''))) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export async function rekapKelas(req, res, next) {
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
        pesan: 'Anda tidak memiliki akses ke laporan kelas ini',
      });
    }

    let kuisId = null;
    if (req.query?.kuisId !== undefined && req.query.kuisId !== '') {
      kuisId = parseId(req.query.kuisId);
      if (!kuisId) {
        return res.status(400).json({
          data: null,
          pesan: 'Parameter kuisId tidak valid',
        });
      }
    }

    let rentang = null;
    const formatTanggal = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
    if (req.query?.mulai || req.query?.selesai) {
      if (!formatTanggal.test(req.query.mulai ?? '') || !formatTanggal.test(req.query.selesai ?? '') || req.query.mulai >= req.query.selesai) {
        return res.status(400).json({ data: null, pesan: 'Parameter mulai dan selesai harus berformat YYYY-MM-DD dan mulai harus sebelum selesai' });
      }
      rentang = { mulai: req.query.mulai, selesai: req.query.selesai };
    } else if (req.query?.periode !== undefined && req.query.periode !== '') {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(req.query.periode)) {
        return res.status(400).json({ data: null, pesan: 'Parameter periode harus berformat YYYY-MM' });
      }
      const [tahun, bulan] = req.query.periode.split('-').map(Number);
      const akhir = new Date(Date.UTC(tahun, bulan, 1));
      rentang = {
        mulai: `${req.query.periode}-01`,
        selesai: akhir.toISOString().slice(0, 10),
      };
    }

    const rekap = await Laporan.ambilRekapKelas(kelasId, kuisId, rentang);
    return res.json({
      data: {
        kelas: {
          id: kelas.id,
          nama: kelas.nama,
          tahun_ajaran: kelas.tahun_ajaran,
          kode_gabung: kelas.kode_gabung,
        },
        ...rekap,
      },
      pesan: 'Rekap laporan kelas berhasil dimuat',
    });
  } catch (err) {
    return next(err);
  }
}
