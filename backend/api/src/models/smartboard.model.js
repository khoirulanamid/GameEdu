import { db } from '../config/db.js';

export async function hubungkanSmartboard(kodePairing) {
  const [baris] = await db.execute(
    `SELECT id, guru_id, nama, kode_pairing, terakhir_aktif
     FROM smartboard
     WHERE kode_pairing = :kodePairing
     LIMIT 1`,
    { kodePairing },
  );
  const smartboard = baris[0];
  if (!smartboard) return null;

  await db.execute(
    'UPDATE smartboard SET terakhir_aktif = NOW() WHERE id = :id',
    { id: smartboard.id },
  );
  return { ...smartboard, terakhir_aktif: new Date() };
}

export async function daftarSmartboardGuru(guruId) {
  const [baris] = await db.execute(
    `SELECT id, guru_id, nama, kode_pairing, terakhir_aktif
     FROM smartboard WHERE guru_id = :guruId ORDER BY nama`,
    { guruId },
  );
  return baris;
}

export async function buatSmartboardGuru({ guruId, nama, kodePairing }) {
  const [hasil] = await db.execute(
    `INSERT INTO smartboard (guru_id, nama, kode_pairing)
     VALUES (:guruId, :nama, :kodePairing)`,
    { guruId, nama, kodePairing },
  );
  const [baris] = await db.execute(
    'SELECT id, guru_id, nama, kode_pairing, terakhir_aktif FROM smartboard WHERE id = :id',
    { id: hasil.insertId },
  );
  return baris[0];
}

export async function hapusSmartboardGuru(guruId, id) {
  const [hasil] = await db.execute(
    'DELETE FROM smartboard WHERE id = :id AND guru_id = :guruId',
    { id, guruId },
  );
  return hasil.affectedRows > 0;
}

export async function cariSmartboardDariKode(kodePairing) {
  const [baris] = await db.execute(
    'SELECT id, guru_id, nama, kode_pairing, terakhir_aktif FROM smartboard WHERE kode_pairing = :kodePairing LIMIT 1',
    { kodePairing },
  );
  return baris[0] || null;
}

export async function cariSmartboardDariId(id) {
  const [rows] = await db.execute(
    'SELECT id, guru_id, nama, kode_pairing, terakhir_aktif FROM smartboard WHERE id = :id LIMIT 1',
    { id },
  );
  return rows[0] || null;
}
