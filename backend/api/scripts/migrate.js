import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const mode = process.argv[2] || 'migrate';
if (!['migrate', 'migrate-akun', 'seed'].includes(mode)) {
  throw new Error('Mode harus migrate, migrate-akun, atau seed');
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.resolve(scriptDir, '..');
const rootDir = path.resolve(apiDir, '..', '..');
dotenv.config({ path: path.join(apiDir, '.env') });

const database = process.env.DB_NAME || 'dolan';
if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error('DB_NAME hanya boleh berisi huruf, angka, dan garis bawah');
}

async function hitungDataPenting(connection, dbName) {
  const tabelTarget = ['guru', 'kelas', 'kuis', 'sesi'];
  const [adaTabel] = await connection.query(
    `SELECT TABLE_NAME
     FROM INFORMATION_SCHEMA.TABLES
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME IN ('guru', 'kelas', 'kuis', 'sesi')`,
    [dbName],
  );
  const setTabel = new Set(adaTabel.map((row) => row.TABLE_NAME));
  const hasil = {};
  for (const nama of tabelTarget) {
    if (!setTabel.has(nama)) {
      hasil[nama] = null;
      continue;
    }
    const [rows] = await connection.query(`SELECT COUNT(*) AS jumlah FROM \`${nama}\``);
    hasil[nama] = Number(rows[0]?.jumlah ?? 0);
  }
  return hasil;
}

async function jalankanMigrasiAkunGuru(connection, dbName) {
  const [kolomRows] = await connection.query(
    `SELECT COLUMN_NAME
     FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'guru' AND COLUMN_NAME IN ('peran', 'status', 'foto_profil', 'acak_opsi_jawaban', 'tampilkan_pembahasan', 'efek_suara')`,
    [dbName],
  );
  const kolomAda = new Set(kolomRows.map((row) => row.COLUMN_NAME));
  const perubahan = [];

  if (!kolomAda.has('peran')) {
    await connection.query(
      "ALTER TABLE guru ADD COLUMN peran ENUM('admin', 'guru') NOT NULL DEFAULT 'guru' AFTER sekolah",
    );
    perubahan.push('peran');
  }

  if (!kolomAda.has('status')) {
    await connection.query(
      "ALTER TABLE guru ADD COLUMN status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif' AFTER peran",
    );
    perubahan.push('status');
  }

  if (!kolomAda.has('foto_profil')) {
    await connection.query('ALTER TABLE guru ADD COLUMN foto_profil MEDIUMTEXT NULL AFTER status');
    perubahan.push('foto_profil');
  }
  if (!kolomAda.has('acak_opsi_jawaban')) {
    await connection.query('ALTER TABLE guru ADD COLUMN acak_opsi_jawaban TINYINT(1) NOT NULL DEFAULT 1 AFTER foto_profil');
    perubahan.push('acak_opsi_jawaban');
  }
  if (!kolomAda.has('tampilkan_pembahasan')) {
    await connection.query('ALTER TABLE guru ADD COLUMN tampilkan_pembahasan TINYINT(1) NOT NULL DEFAULT 1 AFTER acak_opsi_jawaban');
    perubahan.push('tampilkan_pembahasan');
  }
  if (!kolomAda.has('efek_suara')) {
    await connection.query('ALTER TABLE guru ADD COLUMN efek_suara TINYINT(1) NOT NULL DEFAULT 1 AFTER tampilkan_pembahasan');
    perubahan.push('efek_suara');
  }
  const [kolomGame] = await connection.query(
    `SELECT TABLE_NAME, COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS
     WHERE TABLE_SCHEMA = ? AND ((TABLE_NAME = 'sesi' AND COLUMN_NAME IN ('batas_salah', 'durasi_soal_detik'))
       OR (TABLE_NAME = 'peserta_sesi' AND COLUMN_NAME IN ('jumlah_salah', 'sudah_tebus'))
       OR (TABLE_NAME = 'soal' AND COLUMN_NAME = 'petunjuk')
       OR (TABLE_NAME = 'siswa' AND COLUMN_NAME = 'foto_profil')
       OR (TABLE_NAME = 'guru' AND COLUMN_NAME = 'keluar_otomatis_menit'))`,
    [dbName],
  );
  const adaGame = new Set(kolomGame.map((row) => `${row.TABLE_NAME}.${row.COLUMN_NAME}`));
  if (!adaGame.has('sesi.batas_salah')) await connection.query('ALTER TABLE sesi ADD COLUMN batas_salah TINYINT NOT NULL DEFAULT 3 AFTER mode');
  if (!adaGame.has('sesi.durasi_soal_detik')) await connection.query('ALTER TABLE sesi ADD COLUMN durasi_soal_detik INT NULL AFTER batas_salah');
  if (!adaGame.has('peserta_sesi.jumlah_salah')) await connection.query('ALTER TABLE peserta_sesi ADD COLUMN jumlah_salah INT NOT NULL DEFAULT 0 AFTER tereliminasi');
  if (!adaGame.has('peserta_sesi.sudah_tebus')) await connection.query('ALTER TABLE peserta_sesi ADD COLUMN sudah_tebus BOOLEAN NOT NULL DEFAULT FALSE AFTER jumlah_salah');
  const [kolomPetak] = await connection.query("SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'petak_sawah' AND COLUMN_NAME = 'poin_panen'", [dbName]);
  if (kolomPetak.length === 0) await connection.query('ALTER TABLE petak_sawah ADD COLUMN poin_panen INT NULL AFTER tim_pemilik');
  if (!adaGame.has('soal.petunjuk')) await connection.query('ALTER TABLE soal ADD COLUMN petunjuk TEXT NULL');
  if (!adaGame.has('siswa.foto_profil')) await connection.query('ALTER TABLE siswa ADD COLUMN foto_profil MEDIUMTEXT NULL AFTER tim_default');
  if (!adaGame.has('guru.keluar_otomatis_menit')) await connection.query('ALTER TABLE guru ADD COLUMN keluar_otomatis_menit INT NOT NULL DEFAULT 30 AFTER efek_suara');
  await connection.query('ALTER TABLE kuis MODIFY kelas_sasaran VARCHAR(40) NOT NULL');
  await connection.query(`CREATE TABLE IF NOT EXISTS permainan_state (
    sesi_id INT PRIMARY KEY,
    data JSON NOT NULL,
    diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  ) ENGINE=InnoDB`);
  await connection.query(`CREATE TABLE IF NOT EXISTS riwayat_permainan (
    id INT AUTO_INCREMENT PRIMARY KEY,
    sesi_id INT NOT NULL,
    permainan_ke INT NOT NULL,
    selesai_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_riwayat_sesi_ke (sesi_id, permainan_ke)
  ) ENGINE=InnoDB`);
  await connection.query(`CREATE TABLE IF NOT EXISTS riwayat_peserta (
    id INT AUTO_INCREMENT PRIMARY KEY,
    riwayat_id INT NOT NULL,
    siswa_id INT NULL,
    nama VARCHAR(120) NOT NULL,
    tim VARCHAR(1) NULL,
    poin INT NOT NULL DEFAULT 0,
    peringkat INT NOT NULL,
    INDEX idx_riwayat_peserta (riwayat_id)
  ) ENGINE=InnoDB`);
  await connection.query("UPDATE guru SET peran = 'guru' WHERE peran IS NULL OR peran = ''");
  await connection.query("UPDATE guru SET status = 'aktif' WHERE status IS NULL OR status = ''");
  await connection.query(
    "UPDATE guru SET peran = 'admin', status = 'aktif' WHERE email = 'admin@sekolah.sch.id'",
  );

  if (perubahan.length > 0) {
    console.log(`Migrasi kolom guru selesai: kolom [${perubahan.join(', ')}] ditambahkan.`);
  } else {
    console.log('Migrasi kolom guru dilewati: kolom peran, status, foto_profil, dan acak_opsi_jawaban sudah ada.');
  }
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  multipleStatements: true,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${database}\``);

  if (mode === 'migrate') {
    const sebelum = await hitungDataPenting(connection, database);
    const schemaFile = await readFile(path.join(rootDir, 'sql', 'schema.sql'), 'utf8');
    const schema = schemaFile
      .replace(/CREATE DATABASE IF NOT EXISTS\s+\w+[^;]*;/i, '')
      .replace(/^\s*USE\s+\w+\s*;/im, '');
    await connection.query(schema);
    await jalankanMigrasiAkunGuru(connection, database);
    const sesudah = await hitungDataPenting(connection, database);
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`Migrate selesai: database ${database}, ${tables.length} tabel siap.`);
    console.log(`Ringkasan baris sebelum: ${JSON.stringify(sebelum)}`);
    console.log(`Ringkasan baris sesudah: ${JSON.stringify(sesudah)}`);
  } else if (mode === 'migrate-akun') {
    const sebelum = await hitungDataPenting(connection, database);
    if (sebelum.guru === null) {
      throw new Error(`Tabel guru belum ditemukan di database ${database}. Jalankan db:migrate terlebih dahulu.`);
    }
    await jalankanMigrasiAkunGuru(connection, database);
    const sesudah = await hitungDataPenting(connection, database);
    console.log(`Ringkasan baris sebelum: ${JSON.stringify(sebelum)}`);
    console.log(`Ringkasan baris sesudah: ${JSON.stringify(sesudah)}`);
  } else {
    const [rows] = await connection.query('SELECT COUNT(*) AS jumlah FROM guru');
    if (rows[0].jumlah > 0) {
      console.log(`Seed dilewati: database ${database} sudah berisi data.`);
    } else {
      const seed = await readFile(path.join(rootDir, 'sql', 'seed.sql'), 'utf8');
      await connection.query(seed);
      console.log(`Seed selesai: data awal masuk ke database ${database}.`);
    }
  }
} finally {
  await connection.end();
}
