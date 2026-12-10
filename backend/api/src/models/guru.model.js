import { db } from '../config/db.js';

export async function cariGuruDariEmail(email) {
  const [baris] = await db.execute(
    `SELECT id, nama, email, password_hash, mapel, sekolah, created_at
     FROM guru
     WHERE email = :email
     LIMIT 1`,
    { email },
  );
  return baris[0] || null;
}
