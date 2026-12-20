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

export async function riwayatPermainan(req, res, next) {
  try {
    const { db } = await import('../config/db.js');
    const syarat = ['s.guru_id = :guruId'];
    const params = { guruId: req.guru.id };
    if (req.query.kelasId) { syarat.push('s.kelas_id = :kelasId'); params.kelasId = Number(req.query.kelasId); }
    if (req.query.kuisId) { syarat.push('s.kuis_id = :kuisId'); params.kuisId = Number(req.query.kuisId); }
    if (req.query.template) { syarat.push('s.template = :template'); params.template = String(req.query.template); }
    const [baris] = await db.execute(
      `SELECT r.id, r.permainan_ke, r.selesai_at, s.id AS sesi_id, s.nama AS nama_sesi, s.template, s.mode,
              k.nama AS nama_kelas, q.judul AS judul_kuis, q.bab, q.mapel,
              rp.siswa_id, rp.nama, rp.tim, rp.poin, rp.peringkat
       FROM riwayat_permainan r
       JOIN sesi s ON s.id = r.sesi_id
       LEFT JOIN kelas k ON k.id = s.kelas_id
       LEFT JOIN kuis q ON q.id = s.kuis_id
       LEFT JOIN riwayat_peserta rp ON rp.riwayat_id = r.id
       WHERE ${syarat.join(' AND ')}
       ORDER BY r.selesai_at DESC, r.id DESC, rp.peringkat ASC, rp.poin DESC
       LIMIT 500`,
      params,
    );
    const peta = new Map();
    for (const item of baris) {
      if (!peta.has(item.id)) {
        peta.set(item.id, {
          id: item.id,
          permainanKe: item.permainan_ke,
          selesaiAt: item.selesai_at,
          sesiId: item.sesi_id,
          namaSesi: item.nama_sesi,
          template: item.template,
          mode: item.mode,
          namaKelas: item.nama_kelas,
          judulKuis: item.judul_kuis,
          bab: item.bab,
          mapel: item.mapel,
          peserta: [],
        });
      }
      if (item.nama) peta.get(item.id).peserta.push({ siswaId: item.siswa_id, nama: item.nama, tim: item.tim, poin: item.poin, peringkat: item.peringkat });
    }
    return res.json({ data: [...peta.values()].slice(0, 50), pesan: 'Riwayat permainan berhasil dimuat' });
  } catch (err) {
    return next(err);
  }
}
