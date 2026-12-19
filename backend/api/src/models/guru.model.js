import { db } from '../config/db.js';

export async function cariGuruDariEmail(email) {
  const [baris] = await db.execute(
    `SELECT id, nama, email, password_hash, mapel, sekolah, peran, status, created_at
     FROM guru
     WHERE email = :email
     LIMIT 1`,
    { email },
  );
  return baris[0] || null;
}

export async function cariGuruDariId(id) {
  const [baris] = await db.execute(
    `SELECT id, nama, email, mapel, sekolah, peran, status, foto_profil, acak_opsi_jawaban, tampilkan_pembahasan, efek_suara, keluar_otomatis_menit, created_at
     FROM guru
     WHERE id = :id
     LIMIT 1`,
    { id },
  );
  return baris[0] || null;
}

export async function cariGuruDenganPasswordDariId(id) {
  const [baris] = await db.execute(
    `SELECT id, nama, email, password_hash, mapel, sekolah, peran, status, created_at
     FROM guru
     WHERE id = :id
     LIMIT 1`,
    { id },
  );
  return baris[0] || null;
}

export async function ubahProfilGuru(id, { nama, mapel, sekolah }) {
  await db.execute(
    `UPDATE guru
     SET nama = :nama,
         mapel = :mapel,
         sekolah = :sekolah
     WHERE id = :id`,
    { id, nama, mapel, sekolah },
  );
  return cariGuruDariId(id);
}

export async function ubahPasswordGuru(id, passwordHash) {
  await db.execute(
    `UPDATE guru
     SET password_hash = :passwordHash
     WHERE id = :id`,
    { id, passwordHash },
  );
}
export async function hapusGuru(id) {
  const [hasil] = await db.execute('DELETE FROM guru WHERE id = :id', { id });
  return hasil.affectedRows > 0;
}

export async function ubahFotoProfilGuru(id, fotoProfil) {
  await db.execute('UPDATE guru SET foto_profil = :fotoProfil WHERE id = :id', { id, fotoProfil });
  return cariGuruDariId(id);
}

const KOLOM_PREFERENSI = { acakOpsiJawaban: 'acak_opsi_jawaban', tampilkanPembahasan: 'tampilkan_pembahasan', efekSuara: 'efek_suara', keluarOtomatisMenit: 'keluar_otomatis_menit' };
export async function ubahPreferensiGuru(id, kunci, aktif) {
  const kolom = KOLOM_PREFERENSI[kunci];
  if (!kolom) return null;
  const nilai = kunci === 'keluarOtomatisMenit' ? Number(aktif) : (aktif ? 1 : 0);
  await db.execute(`UPDATE guru SET ${kolom} = :aktif WHERE id = :id`, { id, aktif: nilai });
  return cariGuruDariId(id);
}
export async function ubahAcakOpsiGuru(id, aktif) {
  await db.execute('UPDATE guru SET acak_opsi_jawaban = :aktif WHERE id = :id', { id, aktif: aktif ? 1 : 0 });
  return cariGuruDariId(id);
}
