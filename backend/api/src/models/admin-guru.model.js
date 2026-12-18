import { db } from '../config/db.js';

const KOLOM_AMAN = 'id, nama, email, mapel, sekolah, peran, status, created_at';

export async function daftarGuru() {
  const [baris] = await db.execute(
    `SELECT ${KOLOM_AMAN} FROM guru ORDER BY peran ASC, nama ASC, id ASC`,
  );
  return baris;
}

export async function cariGuruAdminDariId(id) {
  const [baris] = await db.execute(
    `SELECT ${KOLOM_AMAN} FROM guru WHERE id = :id LIMIT 1`,
    { id },
  );
  return baris[0] || null;
}

export async function cariGuruAdminDariEmail(email, kecualiId = null) {
  const [baris] = await db.execute(
    `SELECT ${KOLOM_AMAN} FROM guru
     WHERE email = :email AND (:kecualiId IS NULL OR id <> :kecualiId)
     LIMIT 1`,
    { email, kecualiId },
  );
  return baris[0] || null;
}

export async function buatGuruAdmin({ nama, email, passwordHash, mapel, sekolah, peran }) {
  const [hasil] = await db.execute(
    `INSERT INTO guru (nama, email, password_hash, mapel, sekolah, peran, status)
     VALUES (:nama, :email, :passwordHash, :mapel, :sekolah, :peran, 'aktif')`,
    { nama, email, passwordHash, mapel, sekolah, peran },
  );
  return cariGuruAdminDariId(hasil.insertId);
}

export async function ubahGuruAdmin(id, { nama, email, mapel, sekolah, peran }) {
  await db.execute(
    `UPDATE guru
     SET nama = :nama, email = :email, mapel = :mapel,
         sekolah = :sekolah, peran = :peran
     WHERE id = :id`,
    { id, nama, email, mapel, sekolah, peran },
  );
  return cariGuruAdminDariId(id);
}

export async function ubahStatusGuruAdmin(id, status) {
  await db.execute(
    'UPDATE guru SET status = :status WHERE id = :id',
    { id, status },
  );
  return cariGuruAdminDariId(id);
}

export async function resetPasswordGuruAdmin(id, passwordHash) {
  await db.execute(
    'UPDATE guru SET password_hash = :passwordHash WHERE id = :id',
    { id, passwordHash },
  );
  return cariGuruAdminDariId(id);
}
