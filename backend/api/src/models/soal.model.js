import * as dbModule from '../config/db.js';

function getPool() {
  return dbModule.default ?? dbModule.db ?? dbModule.pool;
}

export async function withTransaction(callback) {
  const pool = getPool();
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const hasil = await callback(conn);
    await conn.commit();
    return hasil;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function findByKuisId(kuisId, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk
     FROM soal
     WHERE kuis_id = ?
     ORDER BY id ASC`,
    [kuisId],
  );
  return rows;
}

export async function findById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk
     FROM soal
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function findWithGuruById(id, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT
       s.id,
       s.kuis_id,
       s.tipe,
       s.teks,
       s.bloom,
       s.kesulitan,
       s.durasi_detik,
       s.pembahasan,
       s.petunjuk,
       k.guru_id
     FROM soal s
     INNER JOIN kuis k ON k.id = s.kuis_id
     WHERE s.id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function create(data, conn = getPool()) {
  const {
    kuis_id,
    tipe,
    teks,
    bloom,
    kesulitan,
    durasi_detik,
    pembahasan,
    petunjuk,
  } = data;

  const [result] = await conn.query(
    `INSERT INTO soal (kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk],
  );

  return findById(result.insertId, conn);
}

export async function updateById(id, data, conn = getPool()) {
  const {
    kuis_id,
    tipe,
    teks,
    bloom,
    kesulitan,
    durasi_detik,
    pembahasan,
    petunjuk,
  } = data;

  await conn.query(
    `UPDATE soal
     SET kuis_id = ?, tipe = ?, teks = ?, bloom = ?, kesulitan = ?, durasi_detik = ?, pembahasan = ?, petunjuk = ?
     WHERE id = ?`,
    [kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk, id],
  );

  return findById(id, conn);
}

export async function deleteById(id, conn = getPool()) {
  const [result] = await conn.query(`DELETE FROM soal WHERE id = ?`, [id]);
  return result.affectedRows > 0;
}

export async function deleteByKuisId(kuisId, conn = getPool()) {
  const [result] = await conn.query(`DELETE FROM soal WHERE kuis_id = ?`, [
    kuisId,
  ]);
  return result.affectedRows;
}
