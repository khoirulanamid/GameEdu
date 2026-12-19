import { db } from '../config/db.js';

export async function cariSiswaDariKodeKelasDanNis(kodeKelas, nis) {
  const [baris] = await db.execute(
    `SELECT
       sw.id,
       sw.kelas_id,
       sw.nama,
       sw.nis,
       sw.tim_default,
       sw.foto_profil,
       sw.login_terakhir,
       k.nama AS nama_kelas,
       k.tahun_ajaran,
       k.kode_gabung,
       k.guru_id
     FROM siswa sw
     JOIN kelas k ON k.id = sw.kelas_id
     WHERE UPPER(k.kode_gabung) = :kodeKelas AND sw.nis = :nis
     LIMIT 1`,
    { kodeKelas, nis },
  );
  return baris[0] || null;
}

export async function catatLoginSiswa(siswaId) {
  await db.execute('UPDATE siswa SET login_terakhir = NOW() WHERE id = :siswaId', { siswaId });
}

export async function cariSiswaDariId(siswaId) {
  const [baris] = await db.execute(
    `SELECT
       sw.id,
       sw.kelas_id,
       sw.nama,
       sw.nis,
       sw.tim_default,
       sw.foto_profil,
       sw.login_terakhir,
       k.nama AS nama_kelas,
       k.tahun_ajaran,
       k.kode_gabung,
       k.guru_id
     FROM siswa sw
     JOIN kelas k ON k.id = sw.kelas_id
     WHERE sw.id = :siswaId
     LIMIT 1`,
    { siswaId },
  );
  return baris[0] || null;
}

export async function daftarSesiKelasSiswa(kelasId) {
  const [baris] = await db.execute(
    `SELECT
       s.id,
       s.nama,
       s.template,
       s.mode,
       s.kode_room,
       s.status,
       s.jadwal,
       s.mulai_at,
       k.judul AS judul_kuis,
       k.mapel
     FROM sesi s
     JOIN kuis k ON k.id = s.kuis_id
     WHERE s.kelas_id = :kelasId AND s.status IN ('berlangsung', 'terjadwal')
     ORDER BY FIELD(s.status, 'berlangsung', 'terjadwal'), COALESCE(s.mulai_at, s.jadwal, s.id) DESC`,
    { kelasId },
  );
  return baris;
}

export async function statistikSiswa(siswaId) {
  const [[latihanStats], [jawabanStats], [sesiStats]] = await Promise.all([
    db.execute(
      `SELECT
         COUNT(*) AS total_latihan,
         COALESCE(ROUND(AVG(skor)), 0) AS rata_rata_skor
       FROM latihan
       WHERE siswa_id = :siswaId`,
      { siswaId },
    ),
    db.execute(
      `SELECT
         COUNT(*) AS total_jawaban,
         COALESCE(SUM(CASE WHEN benar = 1 THEN 1 ELSE 0 END), 0) AS total_benar
       FROM jawaban
       WHERE siswa_id = :siswaId`,
      { siswaId },
    ),
    db.execute(
      `SELECT COALESCE(SUM(poin), 0) AS poin_sesi
       FROM peserta_sesi
       WHERE siswa_id = :siswaId`,
      { siswaId },
    ),
  ]);

  const l = latihanStats[0] || {};
  const j = jawabanStats[0] || {};
  const p = sesiStats[0] || {};
  const totalJawaban = Number(j.total_jawaban || 0);
  const totalBenar = Number(j.total_benar || 0);

  return {
    totalLatihan: Number(l.total_latihan || 0),
    rataRataSkor: Number(l.rata_rata_skor || 0),
    totalJawaban,
    akurasiPersen: totalJawaban > 0 ? Math.round((totalBenar / totalJawaban) * 100) : 0,
    poinSesi: Number(p.poin_sesi || 0),
  };
}

export async function latihanTerakhirSiswa(siswaId, limit = 5) {
  const batas = Math.max(1, Math.min(20, Number(limit) || 5));
  const [baris] = await db.execute(
    `SELECT
       l.id,
       l.kuis_id,
       l.skor,
       l.mulai_at,
       l.selesai_at,
       k.judul,
       k.mapel,
       k.bab
     FROM latihan l
     JOIN kuis k ON k.id = l.kuis_id
     WHERE l.siswa_id = :siswaId
     ORDER BY COALESCE(l.selesai_at, l.mulai_at) DESC, l.id DESC
     LIMIT ${batas}`,
    { siswaId },
  );
  return baris;
}

export async function cariSesiDariKodeRoom(kodeRoom) {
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
       s.status,
       s.jadwal,
       s.mulai_at,
       k.judul AS judul_kuis,
       k.mapel
     FROM sesi s
     JOIN kuis k ON k.id = s.kuis_id
     WHERE UPPER(s.kode_room) = :kodeRoom
     LIMIT 1`,
    { kodeRoom },
  );
  return baris[0] || null;
}

export async function cariAtauGabungPesertaSesi({ sesiId, siswaId, tim }) {
  const [sudahAda] = await db.execute(
    `SELECT id, sesi_id, siswa_id, tim, poin, tereliminasi
     FROM peserta_sesi
     WHERE sesi_id = :sesiId AND siswa_id = :siswaId
     LIMIT 1`,
    { sesiId, siswaId },
  );
  if (sudahAda[0]) return { peserta: sudahAda[0], baruBergabung: false };

  const [hasil] = await db.execute(
    `INSERT INTO peserta_sesi (sesi_id, siswa_id, tim, poin, tereliminasi)
     VALUES (:sesiId, :siswaId, :tim, 0, 0)`,
    { sesiId, siswaId, tim },
  );
  const [baru] = await db.execute(
    `SELECT id, sesi_id, siswa_id, tim, poin, tereliminasi
     FROM peserta_sesi
     WHERE id = :id
     LIMIT 1`,
    { id: hasil.insertId },
  );
  return { peserta: baru[0], baruBergabung: true };
}

export async function daftarLatihanUntukKelas(guruId, siswaId) {
  const [baris] = await db.execute(
    `SELECT
       k.id,
       k.judul,
       k.mapel,
       k.bab,
       k.kelas_sasaran,
       (SELECT COUNT(*) FROM soal s WHERE s.kuis_id = k.id) AS jumlah_soal,
       (
         SELECT MAX(l.skor)
         FROM latihan l
         WHERE l.kuis_id = k.id AND l.siswa_id = :siswaId AND l.selesai_at IS NOT NULL
       ) AS skor_terakhir,
       (
         SELECT l.selesai_at
         FROM latihan l
         WHERE l.kuis_id = k.id AND l.siswa_id = :siswaId
         ORDER BY l.id DESC
         LIMIT 1
       ) AS terakhir_dikerjakan,
       (SELECT MIN(s.bloom) FROM soal s WHERE s.kuis_id = k.id) AS bloom_awal,
       (SELECT MAX(s.bloom) FROM soal s WHERE s.kuis_id = k.id) AS bloom_akhir,
       (SELECT s.kesulitan FROM soal s WHERE s.kuis_id = k.id GROUP BY s.kesulitan ORDER BY COUNT(*) DESC LIMIT 1) AS kesulitan,
       (SELECT COUNT(*) FROM jawaban j JOIN latihan l ON l.id = j.latihan_id WHERE l.kuis_id = k.id AND l.siswa_id = :siswaId AND l.selesai_at IS NULL AND l.id = (SELECT MAX(l2.id) FROM latihan l2 WHERE l2.kuis_id = k.id AND l2.siswa_id = :siswaId AND l2.selesai_at IS NULL)) AS progres_terjawab
     FROM kuis k
     WHERE k.guru_id = :guruId AND k.status = 'siap'
     ORDER BY k.id DESC`,
    { guruId, siswaId },
  );
  return baris;
}

export async function cariKuisLatihan(guruId, kuisId) {
  const [baris] = await db.execute(
    `SELECT id, guru_id, judul, mapel, bab, kelas_sasaran, status
     FROM kuis
     WHERE id = :kuisId AND guru_id = :guruId AND status = 'siap'
     LIMIT 1`,
    { kuisId, guruId },
  );
  return baris[0] || null;
}

export async function daftarSoalTanpaKunci(kuisId) {
  const [soalRows] = await db.execute(
    `SELECT id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, petunjuk
     FROM soal
     WHERE kuis_id = :kuisId
     ORDER BY id ASC`,
    { kuisId },
  );
  if (soalRows.length === 0) return [];

  const [opsiRows] = await db.execute(
    `SELECT o.id, o.soal_id, o.huruf, o.teks, g.acak_opsi_jawaban
     FROM opsi o
     JOIN soal s ON s.id = o.soal_id
     JOIN kuis k ON k.id = s.kuis_id
     JOIN guru g ON g.id = k.guru_id
     WHERE s.kuis_id = :kuisId
     ORDER BY o.soal_id ASC, o.huruf ASC, o.id ASC`,
    { kuisId },
  );

  const opsiPerSoal = new Map();
  for (const o of opsiRows) {
    if (!opsiPerSoal.has(o.soal_id)) opsiPerSoal.set(o.soal_id, []);
    opsiPerSoal.get(o.soal_id).push({
      id: o.id,
      huruf: o.huruf,
      teks: o.teks,
    });
  }

  const acakOpsi = opsiRows.length === 0 || Boolean(opsiRows[0].acak_opsi_jawaban);
  return soalRows.map((s, idx) => {
    const opsi = s.tipe === 'isian' ? [] : [...(opsiPerSoal.get(s.id) || [])];
    if (acakOpsi) {
      // Acak tetap per soal: urutan sama di HP, smartboard, dan pratinjau.
      let benih = Number(s.id) * 2654435761 % 4294967296;
      const acakTetap = () => { benih = (benih * 1664525 + 1013904223) % 4294967296; return benih / 4294967296; };
      for (let i = opsi.length - 1; i > 0; i -= 1) {
        const j = Math.floor(acakTetap() * (i + 1));
        [opsi[i], opsi[j]] = [opsi[j], opsi[i]];
      }
      opsi.forEach((item, urutan) => { item.huruf = String.fromCharCode(65 + urutan); });
    }
    return {
      id: s.id,
      nomor: idx + 1,
      tipe: s.tipe,
      teks: s.teks,
      bloom: s.bloom,
      kesulitan: s.kesulitan,
      durasiDetik: s.durasi_detik,
      petunjuk: s.petunjuk || null,
      opsi,
    };
  });
}

export async function buatPercobaanLatihan({ siswaId, kuisId }) {
  const [hasil] = await db.execute(
    `INSERT INTO latihan (siswa_id, kuis_id, skor, mulai_at)
     VALUES (:siswaId, :kuisId, 0, NOW())`,
    { siswaId, kuisId },
  );
  const [baris] = await db.execute(
    `SELECT id, siswa_id, kuis_id, skor, mulai_at, selesai_at
     FROM latihan
     WHERE id = :id
     LIMIT 1`,
    { id: hasil.insertId },
  );
  return baris[0];
}

export async function cariPercobaanLatihan(percobaanId, siswaId) {
  const [baris] = await db.execute(
    `SELECT
       l.id,
       l.siswa_id,
       l.kuis_id,
       l.skor,
       l.mulai_at,
       l.selesai_at,
       k.judul AS judul_kuis,
       k.mapel,
       k.bab
     FROM latihan l
     JOIN kuis k ON k.id = l.kuis_id
     WHERE l.id = :percobaanId AND l.siswa_id = :siswaId
     LIMIT 1`,
    { percobaanId, siswaId },
  );
  return baris[0] || null;
}

export async function cariSoalUntukJawaban(kuisId, soalId) {
  const [soalRows] = await db.execute(
    `SELECT id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan
     FROM soal
     WHERE id = :soalId AND kuis_id = :kuisId
     LIMIT 1`,
    { soalId, kuisId },
  );
  const soal = soalRows[0];
  if (!soal) return null;

  const [opsiRows] = await db.execute(
    `SELECT id, soal_id, huruf, teks, is_kunci
     FROM opsi
     WHERE soal_id = :soalId
     ORDER BY huruf ASC, id ASC`,
    { soalId },
  );
  return { ...soal, opsi: opsiRows };
}

export async function cariJawabanLatihanSoal(latihanId, soalId) {
  const [baris] = await db.execute(
    `SELECT id FROM jawaban WHERE latihan_id = :latihanId AND soal_id = :soalId LIMIT 1`,
    { latihanId, soalId },
  );
  return baris[0] || null;
}

export async function simpanJawabanLatihan({
  siswaId,
  soalId,
  opsiId,
  latihanId,
  isian,
  benar,
  waktuMs,
  yakin,
}) {
  const [hasil] = await db.execute(
    `INSERT INTO jawaban
      (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin, created_at)
     VALUES
      (:siswaId, :soalId, :opsiId, NULL, :latihanId, :isian, :benar, :waktuMs, :yakin, NOW())`,
    {
      siswaId,
      soalId,
      opsiId: opsiId || null,
      latihanId,
      isian: isian || null,
      benar: benar ? 1 : 0,
      waktuMs,
      yakin,
    },
  );
  return hasil.insertId;
}

export async function perbaruiSkorLatihan(latihanId, kuisId) {
  const [[totalRow], [jawabRow]] = await Promise.all([
    db.execute('SELECT COUNT(*) AS total_soal FROM soal WHERE kuis_id = :kuisId', { kuisId }),
    db.execute(
      `SELECT
         COUNT(*) AS terjawab,
         COALESCE(SUM(CASE WHEN benar = 1 THEN 1 ELSE 0 END), 0) AS jumlah_benar
       FROM jawaban
       WHERE latihan_id = :latihanId`,
      { latihanId },
    ),
  ]);

  const totalSoal = Number(totalRow[0]?.total_soal || 0);
  const terjawab = Number(jawabRow[0]?.terjawab || 0);
  const jumlahBenar = Number(jawabRow[0]?.jumlah_benar || 0);
  const nilai = totalSoal > 0 ? Math.round((jumlahBenar / totalSoal) * 100) : 0;
  const selesai = totalSoal > 0 && terjawab >= totalSoal;

  await db.execute(
    `UPDATE latihan
     SET skor = :nilai,
         selesai_at = CASE WHEN :selesai = 1 THEN COALESCE(selesai_at, NOW()) ELSE selesai_at END
     WHERE id = :latihanId`,
    { nilai, selesai: selesai ? 1 : 0, latihanId },
  );

  return { totalSoal, terjawab, jumlahBenar, nilai, selesai };
}

export async function selesaikanLatihan(latihanId, skor) {
  await db.execute(
    `UPDATE latihan
     SET skor = :skor,
         selesai_at = COALESCE(selesai_at, NOW())
     WHERE id = :latihanId`,
    { latihanId, skor },
  );
}

export async function detailHasilLatihan(latihanId, kuisId) {
  const [soalRows] = await db.execute(
    `SELECT
       s.id AS soal_id,
       s.tipe,
       s.teks,
       s.bloom,
       s.pembahasan,
       j.id AS jawaban_id,
       j.opsi_id,
       j.isian,
       j.benar,
       j.waktu_ms,
       j.yakin,
       o_pilih.huruf AS huruf_dipilih,
       o_pilih.teks AS teks_dipilih,
       o_kunci.id AS kunci_opsi_id,
       o_kunci.huruf AS kunci_huruf,
       o_kunci.teks AS kunci_teks
     FROM soal s
     LEFT JOIN jawaban j ON j.soal_id = s.id AND j.latihan_id = :latihanId
     LEFT JOIN opsi o_pilih ON o_pilih.id = j.opsi_id
     LEFT JOIN opsi o_kunci ON o_kunci.soal_id = s.id AND o_kunci.is_kunci = 1
     WHERE s.kuis_id = :kuisId
     ORDER BY s.id ASC`,
    { latihanId, kuisId },
  );

  const [bloomRows] = await db.execute(
    `SELECT
       s.bloom,
       COUNT(*) AS total,
       COALESCE(SUM(CASE WHEN j.benar = 1 THEN 1 ELSE 0 END), 0) AS benar
     FROM soal s
     LEFT JOIN jawaban j ON j.soal_id = s.id AND j.latihan_id = :latihanId
     WHERE s.kuis_id = :kuisId
     GROUP BY s.bloom
     ORDER BY s.bloom ASC`,
    { latihanId, kuisId },
  );

  return { soalRows, bloomRows };
}

export async function peringkatKelas({ kelasId, periode }) {
  let kondisiSesi = '';
  let kondisiLatihan = '';
  if (periode === 'minggu') {
    kondisiSesi = 'AND COALESCE(s.mulai_at, s.jadwal, NOW()) >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
    kondisiLatihan = 'AND COALESCE(l.selesai_at, l.mulai_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
  } else if (periode === 'bulan') {
    kondisiSesi = 'AND COALESCE(s.mulai_at, s.jadwal, NOW()) >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
    kondisiLatihan = 'AND COALESCE(l.selesai_at, l.mulai_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
  }

  const [barisSiswa] = await db.execute(
    `SELECT
       sw.id,
       sw.nama,
       sw.nis,
       sw.tim_default,
       sw.foto_profil,
       COALESCE(ps_agg.poin_sesi, 0) AS poin_sesi,
       COALESCE(lt_agg.poin_latihan, 0) AS poin_latihan,
       (COALESCE(ps_agg.poin_sesi, 0) + COALESCE(lt_agg.poin_latihan, 0)) AS total_poin
     FROM siswa sw
     LEFT JOIN (
       SELECT ps.siswa_id, SUM(ps.poin) AS poin_sesi
       FROM peserta_sesi ps
       JOIN sesi s ON s.id = ps.sesi_id
       WHERE 1=1 ${kondisiSesi}
       GROUP BY ps.siswa_id
     ) ps_agg ON ps_agg.siswa_id = sw.id
     LEFT JOIN (
       SELECT l.siswa_id, SUM(l.skor) AS poin_latihan
       FROM latihan l
       WHERE 1=1 ${kondisiLatihan}
       GROUP BY l.siswa_id
     ) lt_agg ON lt_agg.siswa_id = sw.id
     WHERE sw.kelas_id = :kelasId
     ORDER BY total_poin DESC, poin_sesi DESC, sw.nama ASC`,
    { kelasId },
  );

  return barisSiswa;
}


export async function cariPercobaanBelumSelesai(siswaId, kuisId) {
  const [baris] = await db.execute(
    "SELECT id, siswa_id, kuis_id, skor, mulai_at, selesai_at FROM latihan WHERE siswa_id = :siswaId AND kuis_id = :kuisId AND selesai_at IS NULL ORDER BY id DESC LIMIT 1",
    { siswaId, kuisId },
  );
  if (!baris[0]) return null;
  const [jawaban] = await db.execute(
    "SELECT soal_id, benar FROM jawaban WHERE latihan_id = :latihanId",
    { latihanId: baris[0].id },
  );
  return { ...baris[0], terjawabSoalIds: jawaban.map((item) => item.soal_id), hasilTerjawab: jawaban.map((item) => ({ soalId: item.soal_id, benar: Boolean(item.benar) })) };
}

export async function menangSesiTim({ kelasId, periode }) {
  let kondisi = '';
  if (periode === 'minggu') kondisi = 'AND COALESCE(s.mulai_at, s.jadwal, NOW()) >= DATE_SUB(NOW(), INTERVAL 7 DAY)';
  else if (periode === 'bulan') kondisi = 'AND COALESCE(s.mulai_at, s.jadwal, NOW()) >= DATE_SUB(NOW(), INTERVAL 30 DAY)';
  const [baris] = await db.execute(
    `SELECT ps.sesi_id, ps.tim, SUM(ps.poin) AS total
     FROM peserta_sesi ps
     JOIN sesi s ON s.id = ps.sesi_id
     JOIN siswa sw ON sw.id = ps.siswa_id
     WHERE sw.kelas_id = :kelasId ${kondisi}
     GROUP BY ps.sesi_id, ps.tim`,
    { kelasId },
  );
  const perSesi = new Map();
  for (const row of baris) {
    const daftar = perSesi.get(row.sesi_id) || [];
    daftar.push({ tim: row.tim, total: Number(row.total || 0) });
    perSesi.set(row.sesi_id, daftar);
  }
  const menang = { A: 0, B: 0, C: 0, D: 0 };
  for (const daftar of perSesi.values()) {
    const terbaik = Math.max(...daftar.map((item) => item.total));
    if (terbaik <= 0) continue;
    for (const item of daftar) if (item.total === terbaik && menang[item.tim] !== undefined) menang[item.tim] += 1;
  }
  return menang;
}

export async function cariKelasDariKode(kodeKelas) {
  const [baris] = await db.execute(
    'SELECT id, nama, kode_gabung FROM kelas WHERE UPPER(kode_gabung) = :kodeKelas LIMIT 1',
    { kodeKelas },
  );
  return baris[0] || null;
}

export async function timPalingSedikit(kelasId) {
  const [baris] = await db.execute(
    `SELECT tim_default, COUNT(*) AS jumlah FROM siswa WHERE kelas_id = :kelasId GROUP BY tim_default`,
    { kelasId },
  );
  const hitung = { A: 0, B: 0, C: 0, D: 0 };
  for (const item of baris) if (item.tim_default in hitung) hitung[item.tim_default] = Number(item.jumlah);
  return ['A','B','C','D'].sort((a,b) => hitung[a] - hitung[b])[0];
}

export async function buatSiswaBaru(kelasId, nama, nis, tim) {
  const [hasil] = await db.execute(
    'INSERT INTO siswa (kelas_id, nama, nis, tim_default, login_terakhir) VALUES (:kelasId, :nama, :nis, :tim, NOW())',
    { kelasId, nama, nis, tim },
  );
  return hasil.insertId;
}

export async function ubahFotoSiswa(siswaId, fotoProfil) {
  await db.execute('UPDATE siswa SET foto_profil = :fotoProfil WHERE id = :siswaId', { siswaId, fotoProfil });
}
