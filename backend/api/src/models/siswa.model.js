import * as dbModule from '../config/db.js';

const db = dbModule.default ?? dbModule.db ?? dbModule.pool;

export async function cariSemuaByKelas(kelasId) {
  const [rows] = await db.query(
    `SELECT id, kelas_id, nama, nis, tim_default, login_terakhir
     FROM siswa
     WHERE kelas_id = ?
     ORDER BY nama ASC, id ASC`,
    [kelasId],
  );
  return rows;
}

export async function cariByIdDenganKelas(id) {
  const [rows] = await db.query(
    `SELECT
       s.id,
       s.kelas_id,
       s.nama,
       s.nis,
       s.tim_default,
       s.login_terakhir,
       k.guru_id
     FROM siswa s
     JOIN kelas k ON k.id = s.kelas_id
     WHERE s.id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function cariDuplikatNis(kelasId, nis, kecualiId = null) {
  if (kecualiId !== null) {
    const [rows] = await db.query(
      'SELECT id FROM siswa WHERE kelas_id = ? AND nis = ? AND id <> ? LIMIT 1',
      [kelasId, nis, kecualiId],
    );
    return rows[0] ?? null;
  }
  const [rows] = await db.query(
    'SELECT id FROM siswa WHERE kelas_id = ? AND nis = ? LIMIT 1',
    [kelasId, nis],
  );
  return rows[0] ?? null;
}

export async function simpan({ kelasId, nama, nis, timDefault }) {
  const [result] = await db.query(
    `INSERT INTO siswa (kelas_id, nama, nis, tim_default)
     VALUES (?, ?, ?, ?)`,
    [kelasId, nama, nis, timDefault],
  );
  const [rows] = await db.query(
    `SELECT id, kelas_id, nama, nis, tim_default, login_terakhir
     FROM siswa
     WHERE id = ?
     LIMIT 1`,
    [result.insertId],
  );
  return rows[0] ?? null;
}

export async function ubah(id, { nama, nis, timDefault }) {
  await db.query(
    `UPDATE siswa
     SET nama = ?, nis = ?, tim_default = ?
     WHERE id = ?`,
    [nama, nis, timDefault, id],
  );
  const [rows] = await db.query(
    `SELECT id, kelas_id, nama, nis, tim_default, login_terakhir
     FROM siswa
     WHERE id = ?
     LIMIT 1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function hapus(id) {
  const [result] = await db.query('DELETE FROM siswa WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
