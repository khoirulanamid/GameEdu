import * as dbModule from '../config/db.js';

const db = dbModule.default ?? dbModule.db ?? dbModule.pool;

const HURUF_KODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function acakKodeGabung() {
  let kode = '';
  for (let i = 0; i < 3; i += 1) {
    kode += HURUF_KODE[Math.floor(Math.random() * HURUF_KODE.length)];
  }
  return `KLS-${kode}`;
}

export async function cariSemuaByGuru(guruId) {
  const [rows] = await db.query(
    `SELECT
       k.id,
       k.guru_id,
       k.nama,
       k.tahun_ajaran,
       k.kode_gabung,
       COUNT(s.id) AS jumlah_siswa
     FROM kelas k
     LEFT JOIN siswa s ON s.kelas_id = k.id
     WHERE k.guru_id = ?
     GROUP BY k.id, k.guru_id, k.nama, k.tahun_ajaran, k.kode_gabung
     ORDER BY k.id DESC`,
    [guruId],
  );
  return rows.map((row) => ({
    ...row,
    jumlah_siswa: Number(row.jumlah_siswa ?? 0),
  }));
}

export async function cariById(id) {
  const [rows] = await db.query(
    `SELECT
       k.id,
       k.guru_id,
       k.nama,
       k.tahun_ajaran,
       k.kode_gabung,
       COUNT(s.id) AS jumlah_siswa
     FROM kelas k
     LEFT JOIN siswa s ON s.kelas_id = k.id
     WHERE k.id = ?
     GROUP BY k.id, k.guru_id, k.nama, k.tahun_ajaran, k.kode_gabung
     LIMIT 1`,
    [id],
  );
  if (!rows[0]) return null;
  return {
    ...rows[0],
    jumlah_siswa: Number(rows[0].jumlah_siswa ?? 0),
  };
}

export async function buatKodeGabungUnik() {
  for (let percobaan = 0; percobaan < 15; percobaan += 1) {
    const kandidat = acakKodeGabung();
    const [existing] = await db.query(
      'SELECT id FROM kelas WHERE kode_gabung = ? LIMIT 1',
      [kandidat],
    );
    if (existing.length === 0) {
      return kandidat;
    }
  }
  throw new Error('Gagal menghasilkan kode bergabung unik');
}

export async function simpan({ guruId, nama, tahunAjaran }) {
  const kodeGabung = await buatKodeGabungUnik();
  const [result] = await db.query(
    `INSERT INTO kelas (guru_id, nama, tahun_ajaran, kode_gabung)
     VALUES (?, ?, ?, ?)`,
    [guruId, nama, tahunAjaran, kodeGabung],
  );
  return cariById(result.insertId);
}

export async function ubah(id, { nama, tahunAjaran }) {
  await db.query(
    `UPDATE kelas
     SET nama = ?, tahun_ajaran = ?
     WHERE id = ?`,
    [nama, tahunAjaran, id],
  );
  return cariById(id);
}

export async function hapus(id) {
  const [result] = await db.query('DELETE FROM kelas WHERE id = ?', [id]);
  return result.affectedRows > 0;
}
