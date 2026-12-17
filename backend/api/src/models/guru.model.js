import { db } from '../config/db.js';

let kolomPeranStatusAda;

async function periksaKolomPeranStatus() {
  if (kolomPeranStatusAda !== undefined) return kolomPeranStatusAda;
  const [baris] = await db.execute(
    "SELECT COUNT(*) AS jumlah FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME IN (?, ?)",
    ['guru', 'peran', 'status'],
  );
  kolomPeranStatusAda = Number(baris[0]?.jumlah) === 2;
  return kolomPeranStatusAda;
}

export async function cariGuruDariEmail(email) {
  const adaPeranStatus = await periksaKolomPeranStatus();
  const kolomAkun = adaPeranStatus
    ? 'peran, status'
    : "'guru' AS peran, 'aktif' AS status";
  const [baris] = await db.execute(
    'SELECT id, nama, email, password_hash, mapel, sekolah, created_at, ' + kolomAkun + ' FROM guru WHERE email = :email LIMIT 1',
    { email },
  );
  return baris[0] || null;
}
