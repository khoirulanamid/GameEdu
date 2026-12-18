import * as dbModule from '../config/db.js';

const db = dbModule.default ?? dbModule.db ?? dbModule.pool;

const URUTAN_BLOOM = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

export async function ambilRekapKelas(kelasId, kuisId = null, periode = null) {
  const filterKuisSql = kuisId ? ' AND s.kuis_id = ?' : '';
  const filterPeriodeSql = periode ? " AND j.created_at >= ? AND j.created_at < DATE_ADD(?, INTERVAL 1 MONTH)" : '';
  const awalPeriode = periode ? `${periode}-01` : null;
  const paramsJawaban = [kelasId, ...(kuisId ? [kuisId] : []), ...(periode ? [awalPeriode, awalPeriode] : [])];

  // 1. Akurasi per level Bloom + jumlah jawaban + miskonsepsi (yakin tapi salah)
  const [bloomRows] = await db.query(
    `SELECT
       s.bloom,
       ROUND(AVG(j.benar) * 100) AS persen_benar,
       SUM(CASE WHEN j.benar = 1 THEN 1 ELSE 0 END) AS jumlah_benar,
       COUNT(*) AS jumlah_jawaban,
       SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     GROUP BY s.bloom
     ORDER BY s.bloom`,
    paramsJawaban,
  );

  const petaBloom = new Map(
    bloomRows.map((row) => [
      row.bloom,
      {
        bloom: row.bloom,
        persen_benar: Number(row.persen_benar ?? 0),
        jumlah_benar: Number(row.jumlah_benar ?? 0),
        jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
        jumlah_miskonsepsi: Number(row.jumlah_miskonsepsi ?? 0),
      },
    ]),
  );

  const perBloom = URUTAN_BLOOM.map(
    (level) =>
      petaBloom.get(level) ?? {
        bloom: level,
        persen_benar: null,
        jumlah_benar: 0,
        jumlah_jawaban: 0,
        jumlah_miskonsepsi: 0,
      },
  );

  // 2. Ringkasan kelas (total siswa, siswa aktif, sesi selesai, akurasi, HOTS, miskonsepsi)
  const [ringkasanRows] = await db.query(
    `SELECT
       COUNT(*) AS total_jawaban,
       COUNT(DISTINCT j.siswa_id) AS siswa_aktif,
       ROUND(AVG(j.benar) * 100) AS akurasi_persen,
       ROUND(AVG(CASE WHEN s.bloom IN ('C4', 'C5', 'C6') THEN j.benar END) * 100) AS akurasi_hots,
       SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS total_miskonsepsi
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}`,
    paramsJawaban,
  );

  const [[{ total_siswa = 0 } = {}]] = await db.query(
    'SELECT COUNT(*) AS total_siswa FROM siswa WHERE kelas_id = ?',
    [kelasId],
  );

  const sesiFilterSql = `${kuisId ? ' AND kuis_id = ?' : ''}${periode ? ' AND COALESCE(selesai_at, mulai_at, jadwal) >= ? AND COALESCE(selesai_at, mulai_at, jadwal) < DATE_ADD(?, INTERVAL 1 MONTH)' : ''}`;
  const sesiParams = [kelasId, ...(kuisId ? [kuisId] : []), ...(periode ? [awalPeriode, awalPeriode] : [])];
  const [[{ total_sesi = 0 } = {}]] = await db.query(
    `SELECT COUNT(*) AS total_sesi
     FROM sesi
     WHERE kelas_id = ? AND status = 'selesai'${sesiFilterSql}`,
    sesiParams,
  );

  const r = ringkasanRows[0] ?? {};
  const totalSiswaNum = Number(total_siswa ?? 0);
  const siswaAktifNum = Number(r.siswa_aktif ?? 0);

  const ringkasan = {
    total_sesi: Number(total_sesi ?? 0),
    total_siswa: totalSiswaNum,
    siswa_aktif: siswaAktifNum,
    partisipasi_persen:
      totalSiswaNum > 0 ? Math.round((siswaAktifNum / totalSiswaNum) * 100) : 0,
    total_jawaban: Number(r.total_jawaban ?? 0),
    akurasi_persen:
      r.akurasi_persen !== null && r.akurasi_persen !== undefined
        ? Number(r.akurasi_persen)
        : null,
    akurasi_hots:
      r.akurasi_hots !== null && r.akurasi_hots !== undefined
        ? Number(r.akurasi_hots)
        : null,
    total_miskonsepsi: Number(r.total_miskonsepsi ?? 0),
  };

  // 3. Daftar pola yakin-tapi-salah (miskonsepsi) per soal
  const [miskonsepsiRows] = await db.query(
    `SELECT
       s.id AS soal_id,
       s.teks,
       s.bloom,
       COUNT(*) AS jumlah_jawaban,
       SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     GROUP BY s.id, s.teks, s.bloom
     HAVING jumlah_miskonsepsi > 0
     ORDER BY jumlah_miskonsepsi DESC, jumlah_jawaban DESC
     LIMIT 5`,
    paramsJawaban,
  );

  const miskonsepsi = miskonsepsiRows.map((row) => ({
    soal_id: row.soal_id,
    teks: row.teks,
    bloom: row.bloom,
    jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
    jumlah_miskonsepsi: Number(row.jumlah_miskonsepsi ?? 0),
  }));

  // 4. Siswa perlu perhatian (akurasi < 60% atau belum punya jawaban)
  const siswaParams = [...(kuisId ? [kuisId] : []), ...(periode ? [awalPeriode, awalPeriode] : []), kelasId];
  const [siswaRows] = await db.query(
    `SELECT
       sw.id,
       sw.nama,
       sw.nis,
       sw.tim_default,
       COUNT(jf.id) AS jumlah_jawaban,
       ROUND(AVG(jf.benar) * 100) AS akurasi_persen,
       SUM(CASE WHEN jf.yakin = 'yakin' AND jf.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi
     FROM siswa sw
     LEFT JOIN (
       SELECT j.id, j.siswa_id, j.benar, j.yakin
       FROM jawaban j
       JOIN soal s ON s.id = j.soal_id
       ${kuisId || periode ? `WHERE ${[kuisId ? 's.kuis_id = ?' : '', periode ? 'j.created_at >= ? AND j.created_at < DATE_ADD(?, INTERVAL 1 MONTH)' : ''].filter(Boolean).join(' AND ')}` : ''}
     ) jf ON jf.siswa_id = sw.id
     WHERE sw.kelas_id = ?
     GROUP BY sw.id, sw.nama, sw.nis, sw.tim_default
     HAVING jumlah_jawaban = 0 OR akurasi_persen < 60
     ORDER BY (jumlah_jawaban = 0) DESC, akurasi_persen ASC, sw.nama ASC
     LIMIT 6`,
    siswaParams,
  );

  const siswaPerhatian = siswaRows.map((row) => ({
    id: row.id,
    nama: row.nama,
    nis: row.nis,
    tim_default: row.tim_default,
    jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
    akurasi_persen:
      row.akurasi_persen !== null && row.akurasi_persen !== undefined
        ? Number(row.akurasi_persen)
        : null,
    jumlah_miskonsepsi: Number(row.jumlah_miskonsepsi ?? 0),
  }));

  // 5. Soal paling sulit + pengecoh terbanyak
  const [soalSulitRows] = await db.query(
    `SELECT
       s.id AS soal_id,
       s.teks,
       s.tipe,
       s.bloom,
       ROUND(AVG(j.benar) * 100) AS persen_benar,
       COUNT(*) AS jumlah_jawaban,
       SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     GROUP BY s.id, s.teks, s.tipe, s.bloom
     ORDER BY persen_benar ASC, jumlah_jawaban DESC
     LIMIT 5`,
    paramsJawaban,
  );

  const soalSulit = await Promise.all(
    soalSulitRows.map(async (row) => {
      const [pengecohRows] = await db.query(
        `SELECT
           COALESCE(o.teks, j.isian) AS teks_pengecoh,
           COUNT(*) AS jumlah
         FROM jawaban j
         JOIN siswa sw ON sw.id = j.siswa_id
         LEFT JOIN opsi o ON o.id = j.opsi_id
         WHERE sw.kelas_id = ? AND j.soal_id = ? AND j.benar = 0${filterPeriodeSql}
         GROUP BY teks_pengecoh
         ORDER BY jumlah DESC
         LIMIT 1`,
        [kelasId, row.soal_id, ...(periode ? [awalPeriode, awalPeriode] : [])],
      );

      return {
        soal_id: row.soal_id,
        teks: row.teks,
        tipe: row.tipe,
        bloom: row.bloom,
        persen_benar: Number(row.persen_benar ?? 0),
        jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
        jumlah_miskonsepsi: Number(row.jumlah_miskonsepsi ?? 0),
        pengecoh_terbanyak: pengecohRows[0]?.teks_pengecoh ?? null,
      };
    }),
  );

  return {
    periode,
    ringkasan,
    per_bloom: perBloom,
    miskonsepsi,
    siswa_perhatian: siswaPerhatian,
    soal_sulit: soalSulit,
  };
}
