import * as dbModule from '../config/db.js';

function getPool() {
  return dbModule.default ?? dbModule.db ?? dbModule.pool;
}

function formatRingkasanKuis(row) {
  return {
    id: row.id,
    guru_id: row.guru_id,
    judul: row.judul,
    mapel: row.mapel,
    bab: row.bab,
    kelas_sasaran: row.kelas_sasaran,
    status: Number(row.jumlah_soal ?? 0) === 0 ? 'draf' : row.status,
    jumlah_soal: Number(row.jumlah_soal ?? 0),
    sebaran_bloom: {
      c1_c2: Number(row.bloom_c1_c2 ?? 0),
      c3: Number(row.bloom_c3 ?? 0),
      c4_c6: Number(row.bloom_c4_c6 ?? 0),
    },
    sebaran_kesulitan: {
      mudah: Number(row.jumlah_mudah ?? 0),
      sedang: Number(row.jumlah_sedang ?? 0),
      sulit: Number(row.jumlah_sulit ?? 0),
    },
  };
}

export async function findAllByGuru(guruId, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT
       k.id,
       k.guru_id,
       k.judul,
       k.mapel,
       k.bab,
       k.kelas_sasaran,
       k.status,
       COUNT(s.id) AS jumlah_soal,
       SUM(CASE WHEN s.bloom IN ('C1', 'C2') THEN 1 ELSE 0 END) AS bloom_c1_c2,
       SUM(CASE WHEN s.bloom = 'C3' THEN 1 ELSE 0 END) AS bloom_c3,
       SUM(CASE WHEN s.bloom IN ('C4', 'C5', 'C6') THEN 1 ELSE 0 END) AS bloom_c4_c6,
       SUM(CASE WHEN s.kesulitan = 'mudah' THEN 1 ELSE 0 END) AS jumlah_mudah,
       SUM(CASE WHEN s.kesulitan = 'sedang' THEN 1 ELSE 0 END) AS jumlah_sedang,
       SUM(CASE WHEN s.kesulitan = 'sulit' THEN 1 ELSE 0 END) AS jumlah_sulit
     FROM kuis k
     LEFT JOIN soal s ON s.kuis_id = k.id
     WHERE k.guru_id = ?
     GROUP BY k.id, k.guru_id, k.judul, k.mapel, k.bab, k.kelas_sasaran, k.status
     ORDER BY k.bab ASC, k.id ASC`,
    [guruId],
  );

  return rows.map(formatRingkasanKuis);
}

export async function findById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT id, guru_id, judul, mapel, bab, kelas_sasaran, status
     FROM kuis
     WHERE id = ?
     LIMIT 1`,
    [id],
  );

  return rows[0] ?? null;
}

export async function create(data, conn = getPool()) {
  const { guru_id, judul, mapel, bab, kelas_sasaran, status } = data;
  const [result] = await conn.query(
    `INSERT INTO kuis (guru_id, judul, mapel, bab, kelas_sasaran, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [guru_id, judul, mapel, bab, kelas_sasaran, status],
  );

  return findById(result.insertId, conn);
}

export async function updateById(id, data, conn = getPool()) {
  const { judul, mapel, bab, kelas_sasaran, status } = data;
  await conn.query(
    `UPDATE kuis
     SET judul = ?, mapel = ?, bab = ?, kelas_sasaran = ?, status = ?
     WHERE id = ?`,
    [judul, mapel, bab, kelas_sasaran, status, id],
  );

  return findById(id, conn);
}

export async function deleteById(id, conn = getPool()) {
  const [result] = await conn.query(`DELETE FROM kuis WHERE id = ?`, [id]);
  return result.affectedRows > 0;
}
