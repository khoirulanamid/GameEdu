import { db } from '../config/db.js';
import { daftarSoalTanpaKunci } from './mobile.model.js';

export async function daftarSesiSmartboard(guruId) {
  const [baris] = await db.execute(
    `SELECT
       s.id,
       s.guru_id,
       s.kuis_id,
       s.kelas_id,
       s.nama,
       s.template,
       s.mode,
       s.kode_room,
       CASE WHEN s.status <> 'selesai' AND COALESCE(s.jadwal, s.mulai_at) < DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 'selesai' ELSE s.status END AS status,
       s.jadwal,
       s.mulai_at,
       s.selesai_at,
       k.judul AS nama_kuis,
       k.mapel,
       k.bab,
       g.nama AS nama_guru,
       g.mapel AS mapel_guru,
       kl.nama AS nama_kelas,
       (SELECT COUNT(*) FROM siswa sw WHERE sw.kelas_id = kl.id) AS jumlah_siswa_kelas,
       (SELECT COUNT(*) FROM peserta_sesi ps WHERE ps.sesi_id = s.id) AS jumlah_peserta,
       (SELECT COUNT(*) FROM soal so WHERE so.kuis_id = s.kuis_id) AS jumlah_soal
     FROM sesi s
     JOIN kuis k ON k.id = s.kuis_id
     JOIN kelas kl ON kl.id = s.kelas_id
     JOIN guru g ON g.id = s.guru_id
     WHERE s.guru_id = :guruId AND s.status IN ('berlangsung', 'terjadwal', 'selesai')
     ORDER BY FIELD(s.status, 'berlangsung', 'terjadwal', 'selesai'), COALESCE(s.mulai_at, s.jadwal, s.id) DESC`,
    { guruId },
  );
  return baris;
}

export async function cariSesiArena(guruId, kodeRoom) {
  const [baris] = await db.execute(
    `SELECT
       s.id,
       s.guru_id,
       s.kuis_id,
       s.kelas_id,
       s.nama,
       s.template,
       s.mode,
       s.kode_room,
       CASE WHEN s.status <> 'selesai' AND COALESCE(s.jadwal, s.mulai_at) < DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 'selesai' ELSE s.status END AS status,
       s.jadwal,
       s.mulai_at,
       s.selesai_at,
       k.judul AS nama_kuis,
       k.mapel,
       k.bab,
       kl.nama AS nama_kelas,
       g.efek_suara
     FROM sesi s
     JOIN kuis k ON k.id = s.kuis_id
     JOIN kelas kl ON kl.id = s.kelas_id
     JOIN guru g ON g.id = s.guru_id
     WHERE (s.kode_room = :kodeRoom OR s.id = :kodeRoom) AND s.guru_id = :guruId
     LIMIT 1`,
    { kodeRoom, guruId },
  );
  const sesi = baris[0];
  if (!sesi) return null;

  const [pesertaRows, soalRows, petakRows] = await Promise.all([
    db.execute(
      `SELECT
         ps.id,
         ps.siswa_id,
         ps.tim,
         ps.poin,
         ps.tereliminasi,
         sw.nama,
         sw.nis
       FROM peserta_sesi ps
       JOIN siswa sw ON sw.id = ps.siswa_id
       WHERE ps.sesi_id = :sesiId
       ORDER BY ps.poin DESC, sw.nama ASC`,
      { sesiId: sesi.id },
    ),
    daftarSoalTanpaKunci(sesi.kuis_id),
    db.execute(
      `SELECT id, baris, kolom, nilai, tim_pemilik, poin_panen
       FROM petak_sawah
       WHERE sesi_id = :sesiId
       ORDER BY baris ASC, kolom ASC`,
      { sesiId: sesi.id },
    ),
  ]);

  return {
    sesi,
    peserta: pesertaRows[0],
    soal: soalRows,
    petakSawah: petakRows[0],
  };
}
