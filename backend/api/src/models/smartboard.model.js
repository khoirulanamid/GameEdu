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
