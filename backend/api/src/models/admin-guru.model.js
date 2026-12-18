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

export async function catatRiwayatAdmin({ adminId, guruId, aksi, detail }) {
  await db.execute(
    `INSERT INTO riwayat_admin (admin_id, guru_id, aksi, detail)
     VALUES (:adminId, :guruId, :aksi, :detail)`,
    { adminId, guruId, aksi, detail },
  );
}

export async function daftarRiwayatAdmin(limit = 20) {
  const batas = Math.min(Math.max(Number(limit) || 20, 1), 100);
  const [baris] = await db.execute(
    `SELECT r.id, r.aksi, r.detail, r.created_at,
            a.nama AS admin_nama, g.nama AS guru_nama, g.email AS guru_email
     FROM riwayat_admin r
     LEFT JOIN guru a ON a.id = r.admin_id
     LEFT JOIN guru g ON g.id = r.guru_id
     ORDER BY r.id DESC
     LIMIT ${batas}`,
  );
  return baris;
}
