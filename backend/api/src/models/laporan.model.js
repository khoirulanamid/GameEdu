import * as dbModule from '../config/db.js';

const db = dbModule.default ?? dbModule.db ?? dbModule.pool;

const URUTAN_BLOOM = ['C1', 'C2', 'C3', 'C4', 'C5', 'C6'];

export async function ambilRekapKelas(kelasId, kuisId = null, rentang = null) {
  const filterKuisSql = kuisId ? ' AND s.kuis_id = ?' : '';
  const filterPeriodeSql = rentang ? ' AND j.created_at >= ? AND j.created_at < ?' : '';
  const paramsJawaban = [kelasId, ...(kuisId ? [kuisId] : []), ...(rentang ? [rentang.mulai, rentang.selesai] : [])];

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

  const sesiFilterSql = `${kuisId ? ' AND kuis_id = ?' : ''}${rentang ? ' AND COALESCE(selesai_at, mulai_at, jadwal) >= ? AND COALESCE(selesai_at, mulai_at, jadwal) < ?' : ''}`;
  const sesiParams = [kelasId, ...(kuisId ? [kuisId] : []), ...(rentang ? [rentang.mulai, rentang.selesai] : [])];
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
     HAVING SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) > 0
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
  const siswaParams = [...(kuisId ? [kuisId] : []), ...(rentang ? [rentang.mulai, rentang.selesai] : []), kelasId];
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
       ${kuisId || rentang ? `WHERE ${[kuisId ? 's.kuis_id = ?' : '', rentang ? 'j.created_at >= ? AND j.created_at < ?' : ''].filter(Boolean).join(' AND ')}` : ''}
     ) jf ON jf.siswa_id = sw.id
     WHERE sw.kelas_id = ?
     GROUP BY sw.id, sw.nama, sw.nis, sw.tim_default
     HAVING COUNT(jf.id) = 0 OR ROUND(AVG(jf.benar) * 100) < 60
     ORDER BY (COUNT(jf.id) = 0) DESC, akurasi_persen ASC, sw.nama ASC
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
        [kelasId, row.soal_id, ...(rentang ? [rentang.mulai, rentang.selesai] : [])],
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

  // 6. Detail untuk ekspor Excel/PDF guru
  const [perSiswaRows] = await db.query(
    `SELECT
       sw.nis, sw.nama, sw.tim_default,
       COUNT(jf.id) AS jumlah_jawaban,
       SUM(CASE WHEN jf.benar = 1 THEN 1 ELSE 0 END) AS jumlah_benar,
       SUM(CASE WHEN jf.benar = 0 THEN 1 ELSE 0 END) AS jumlah_salah,
       ROUND(AVG(jf.benar) * 100) AS akurasi_persen,
       SUM(CASE WHEN jf.yakin = 'ragu' THEN 1 ELSE 0 END) AS jumlah_ragu,
       SUM(CASE WHEN jf.yakin = 'cukup' THEN 1 ELSE 0 END) AS jumlah_cukup_yakin,
       SUM(CASE WHEN jf.yakin = 'yakin' THEN 1 ELSE 0 END) AS jumlah_yakin,
       SUM(CASE WHEN jf.yakin = 'yakin' AND jf.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi
     FROM siswa sw
     LEFT JOIN (
       SELECT j.id, j.siswa_id, j.benar, j.yakin
       FROM jawaban j
       JOIN soal s ON s.id = j.soal_id
       ${kuisId || rentang ? `WHERE ${[kuisId ? 's.kuis_id = ?' : '', rentang ? 'j.created_at >= ? AND j.created_at < ?' : ''].filter(Boolean).join(' AND ')}` : ''}
     ) jf ON jf.siswa_id = sw.id
     WHERE sw.kelas_id = ?
     GROUP BY sw.id, sw.nis, sw.nama, sw.tim_default
     ORDER BY sw.nama ASC`,
    siswaParams,
  );
  const perSiswa = perSiswaRows.map((row) => {
    const akurasi = row.akurasi_persen === null ? null : Number(row.akurasi_persen);
    const miskonsepsiSiswa = Number(row.jumlah_miskonsepsi ?? 0);
    return {
      nis: row.nis,
      nama: row.nama,
      tim: row.tim_default,
      jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
      jumlah_benar: Number(row.jumlah_benar ?? 0),
      jumlah_salah: Number(row.jumlah_salah ?? 0),
      akurasi_persen: akurasi,
      poin_latihan: Number(row.jumlah_benar ?? 0) * 20,
      jumlah_ragu: Number(row.jumlah_ragu ?? 0),
      jumlah_cukup_yakin: Number(row.jumlah_cukup_yakin ?? 0),
      jumlah_yakin: Number(row.jumlah_yakin ?? 0),
      jumlah_miskonsepsi: miskonsepsiSiswa,
      keterangan: Number(row.jumlah_jawaban ?? 0) === 0 ? 'Belum mengerjakan' : akurasi < 60 || miskonsepsiSiswa >= 3 ? 'Perlu perhatian' : akurasi < 80 ? 'Perlu penguatan' : 'Sudah paham',
    };
  });

  const [perSoalRows] = await db.query(
    `SELECT
       s.id AS soal_id, s.teks, k.judul AS judul_kuis, k.mapel, k.bab, s.bloom, s.kesulitan, s.pembahasan,
       COUNT(j.id) AS jumlah_jawaban,
       SUM(CASE WHEN j.benar = 1 THEN 1 ELSE 0 END) AS jumlah_benar,
       SUM(CASE WHEN j.benar = 0 THEN 1 ELSE 0 END) AS jumlah_salah,
       ROUND(AVG(j.benar) * 100) AS persen_benar,
       SUM(CASE WHEN j.yakin = 'yakin' AND j.benar = 0 THEN 1 ELSE 0 END) AS jumlah_miskonsepsi,
       (SELECT CONCAT(COALESCE(o2.huruf, ''), IF(o2.huruf IS NULL, '', '. '), o2.teks) FROM opsi o2 WHERE o2.soal_id = s.id AND o2.is_kunci = 1 LIMIT 1) AS kunci
     FROM soal s
     JOIN kuis k ON k.id = s.kuis_id
     JOIN jawaban j ON j.soal_id = s.id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     GROUP BY s.id, s.teks, k.judul, k.mapel, k.bab, s.bloom, s.kesulitan, s.pembahasan
     ORDER BY persen_benar ASC, jumlah_miskonsepsi DESC, s.id ASC`,
    paramsJawaban,
  );
  const perSoal = await Promise.all(perSoalRows.map(async (row) => {
    const [pengecohRows] = await db.query(
      `SELECT COALESCE(o.teks, j.isian) AS teks_pengecoh, COUNT(*) AS jumlah
       FROM jawaban j
       JOIN siswa sw ON sw.id = j.siswa_id
       LEFT JOIN opsi o ON o.id = j.opsi_id
       WHERE sw.kelas_id = ? AND j.soal_id = ? AND j.benar = 0${filterPeriodeSql}
       GROUP BY teks_pengecoh ORDER BY jumlah DESC LIMIT 1`,
      [kelasId, row.soal_id, ...(rentang ? [rentang.mulai, rentang.selesai] : [])],
    );
    return {
      soal_id: row.soal_id, teks: row.teks, judul_kuis: row.judul_kuis, mapel: row.mapel, bab: row.bab,
      bloom: row.bloom, kesulitan: row.kesulitan, jumlah_jawaban: Number(row.jumlah_jawaban ?? 0),
      jumlah_benar: Number(row.jumlah_benar ?? 0), jumlah_salah: Number(row.jumlah_salah ?? 0),
      persen_benar: Number(row.persen_benar ?? 0), jumlah_miskonsepsi: Number(row.jumlah_miskonsepsi ?? 0),
      pengecoh_terbanyak: pengecohRows[0]?.teks_pengecoh ?? null,
      jumlah_pengecoh_terbanyak: Number(pengecohRows[0]?.jumlah ?? 0),
      kunci: row.kunci, pembahasan: row.pembahasan,
    };
  }));

  const [keyakinanRows] = await db.query(
    `SELECT j.yakin,
       SUM(CASE WHEN j.benar = 1 THEN 1 ELSE 0 END) AS benar,
       SUM(CASE WHEN j.benar = 0 THEN 1 ELSE 0 END) AS salah,
       COUNT(*) AS total
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN siswa sw ON sw.id = j.siswa_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     GROUP BY j.yakin`,
    paramsJawaban,
  );
  const petaKeyakinan = new Map(keyakinanRows.map((row) => [row.yakin, row]));
  const perKeyakinan = [['ragu', 'Ragu'], ['cukup', 'Cukup yakin'], ['yakin', 'Yakin']].map(([kode, label]) => {
    const row = petaKeyakinan.get(kode) ?? {};
    const total = Number(row.total ?? 0);
    return { kode, label, benar: Number(row.benar ?? 0), salah: Number(row.salah ?? 0), total, persen_benar: total ? Math.round((Number(row.benar ?? 0) / total) * 100) : null };
  });

  const [miskonsepsiDetailRows] = await db.query(
    `SELECT sw.nis, sw.nama, s.teks AS soal, s.bloom, k.mapel, k.bab,
       COALESCE(CONCAT(o.huruf, '. ', o.teks), j.isian) AS jawaban_siswa,
       (SELECT CONCAT(COALESCE(o2.huruf, ''), IF(o2.huruf IS NULL, '', '. '), o2.teks) FROM opsi o2 WHERE o2.soal_id = s.id AND o2.is_kunci = 1 LIMIT 1) AS kunci,
       s.pembahasan, j.created_at
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN kuis k ON k.id = s.kuis_id
     JOIN siswa sw ON sw.id = j.siswa_id
     LEFT JOIN opsi o ON o.id = j.opsi_id
     WHERE sw.kelas_id = ? AND j.yakin = 'yakin' AND j.benar = 0${filterKuisSql}${filterPeriodeSql}
     ORDER BY s.id ASC, sw.nama ASC`,
    paramsJawaban,
  );

  const [dataJawabanRows] = await db.query(
    `SELECT j.created_at, sw.nis, sw.nama, k.judul AS judul_kuis, k.mapel, k.bab,
       s.id AS soal_id, s.teks AS soal, s.bloom, s.kesulitan,
       COALESCE(CONCAT(o.huruf, '. ', o.teks), j.isian) AS jawaban_siswa,
       CASE WHEN j.benar = 1 THEN 'Benar' ELSE 'Salah' END AS hasil,
       j.yakin, j.waktu_ms
     FROM jawaban j
     JOIN soal s ON s.id = j.soal_id
     JOIN kuis k ON k.id = s.kuis_id
     JOIN siswa sw ON sw.id = j.siswa_id
     LEFT JOIN opsi o ON o.id = j.opsi_id
     WHERE sw.kelas_id = ?${filterKuisSql}${filterPeriodeSql}
     ORDER BY j.created_at ASC, j.id ASC`,
    paramsJawaban,
  );

  return {
    rentang,
    ringkasan,
    per_bloom: perBloom,
    per_keyakinan: perKeyakinan,
    per_siswa: perSiswa,
    per_soal: perSoal,
    miskonsepsi,
    miskonsepsi_detail: miskonsepsiDetailRows,
    data_jawaban: dataJawabanRows,
    siswa_perhatian: siswaPerhatian,
    soal_sulit: soalSulit,
  };
}
