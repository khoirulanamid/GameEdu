import * as dbModule from '../config/db.js';

function getPool() {
  return dbModule.default ?? dbModule.db ?? dbModule.pool;
}

function formatOpsi(row) {
  return {
    id: row.id,
    soal_id: row.soal_id,
    huruf: row.huruf,
    teks: row.teks,
    is_kunci: Boolean(row.is_kunci),
  };
}

export async function findBySoalId(soalId, conn = getPool()) {
  const [rows] = await conn.query(
    `SELECT id, soal_id, huruf, teks, is_kunci
     FROM opsi
     WHERE soal_id = ?
     ORDER BY huruf ASC, id ASC`,
    [soalId],
  );
  return rows.map(formatOpsi);
}

export async function findBySoalIds(soalIds, conn = getPool()) {
  if (!Array.isArray(soalIds) || soalIds.length === 0) {
    return [];
  }

  const placeholders = soalIds.map(() => '?').join(', ');
  const [rows] = await conn.query(
    `SELECT id, soal_id, huruf, teks, is_kunci
     FROM opsi
     WHERE soal_id IN (${placeholders})
     ORDER BY soal_id ASC, huruf ASC, id ASC`,
    soalIds,
  );

  return rows.map(formatOpsi);
}

export async function createMany(soalId, opsiList, conn = getPool()) {
  if (!Array.isArray(opsiList) || opsiList.length === 0) {
    return [];
  }

  const placeholders = opsiList.map(() => '(?, ?, ?, ?)').join(', ');
  const values = [];
  for (const item of opsiList) {
    values.push(soalId, item.huruf, item.teks, item.is_kunci ? 1 : 0);
  }

  await conn.query(
    `INSERT INTO opsi (soal_id, huruf, teks, is_kunci)
     VALUES ${placeholders}`,
    values,
  );

  return findBySoalId(soalId, conn);
}

export async function deleteBySoalId(soalId, conn = getPool()) {
  const [result] = await conn.query(`DELETE FROM opsi WHERE soal_id = ?`, [
    soalId,
  ]);
  return result.affectedRows;
}

export async function deleteByKuisId(kuisId, conn = getPool()) {
  const [result] = await conn.query(
    `DELETE o FROM opsi o
     INNER JOIN soal s ON s.id = o.soal_id
     WHERE s.kuis_id = ?`,
    [kuisId],
  );
  return result.affectedRows;
}
