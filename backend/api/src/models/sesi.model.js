import { db } from '../config/db.js';

const PILIH_SESI = `
  SELECT
    s.id,
    s.guru_id,
    s.kuis_id,
    s.kelas_id,
    s.nama,
    s.template,
    s.mode,
    s.batas_salah,
    s.durasi_soal_detik,
    s.kode_room,
    CASE WHEN s.status <> 'selesai' AND COALESCE(s.jadwal, s.mulai_at) < DATE_SUB(NOW(), INTERVAL 1 DAY) THEN 'selesai' ELSE s.status END AS status,
    s.jadwal,
    s.mulai_at,
    s.selesai_at,
    k.judul AS nama_kuis,
    kl.nama AS nama_kelas
  FROM sesi s
  JOIN kuis k ON k.id = s.kuis_id
  JOIN kelas kl ON kl.id = s.kelas_id
`;

export async function daftarSesi(guruId, status) {
  const params = { guruId };
  let sql = `${PILIH_SESI} WHERE s.guru_id = :guruId`;
  if (status) {
    sql += ' AND s.status = :status';
    params.status = status;
  }
  sql += ' ORDER BY COALESCE(s.jadwal, s.mulai_at, s.id) DESC, s.id DESC';
  const [baris] = await db.execute(sql, params);
  return baris;
}

export async function cariSesi(guruId, id) {
  const [baris] = await db.execute(
    `${PILIH_SESI} WHERE s.guru_id = :guruId AND s.id = :id LIMIT 1`,
    { guruId, id },
  );
  return baris[0] || null;
}

export async function kuisDanKelasMilikGuru(guruId, kuisId, kelasId) {
  const [[kuis], [kelas]] = await Promise.all([
    db.execute('SELECT id FROM kuis WHERE id = :kuisId AND guru_id = :guruId LIMIT 1', {
      kuisId,
      guruId,
    }),
    db.execute('SELECT id FROM kelas WHERE id = :kelasId AND guru_id = :guruId LIMIT 1', {
      kelasId,
      guruId,
    }),
  ]);
  return { kuisAda: kuis.length > 0, kelasAda: kelas.length > 0 };
}

export async function kodeRoomDipakai(kodeRoom) {
  const [baris] = await db.execute(
    'SELECT id FROM sesi WHERE kode_room = :kodeRoom LIMIT 1',
    { kodeRoom },
  );
  return baris.length > 0;
}

export async function buatSesi(data) {
  const [hasil] = await db.execute(
    `INSERT INTO sesi
      (guru_id, kuis_id, kelas_id, nama, template, mode, batas_salah, durasi_soal_detik, kode_room, status, jadwal)
     VALUES
      (:guruId, :kuisId, :kelasId, :nama, :template, :mode, :batasSalah, :durasiSoalDetik, :kodeRoom, :status, :jadwal)`,
    data,
  );
  return cariSesi(data.guruId, hasil.insertId);
}

export async function ubahSesi(guruId, id, data) {
  await db.execute(
    `UPDATE sesi
     SET kuis_id = :kuisId,
         kelas_id = :kelasId,
         nama = :nama,
         template = :template,
         mode = :mode,
         batas_salah = :batasSalah,
         durasi_soal_detik = :durasiSoalDetik,
         status = :status,
         jadwal = :jadwal
     WHERE id = :id AND guru_id = :guruId`,
    { ...data, id, guruId },
  );
  return cariSesi(guruId, id);
}

export async function hapusSesi(guruId, id) {
  const [hasil] = await db.execute(
    'DELETE FROM sesi WHERE id = :id AND guru_id = :guruId',
    { id, guruId },
  );
  return hasil.affectedRows > 0;
}
