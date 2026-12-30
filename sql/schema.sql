-- Schema Database DOLAN (Digital Olah Logika Ajar Nusantara)
-- 12 tabel inti sesuai ERD DOLAN + 1 tabel pendukung riwayat admin

CREATE DATABASE IF NOT EXISTS dolan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE dolan;

-- 1. Akun guru
CREATE TABLE IF NOT EXISTS guru (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  mapel VARCHAR(60) NULL,
  sekolah VARCHAR(120) NULL,
  peran ENUM('admin', 'guru') NOT NULL DEFAULT 'guru',
  status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif',
  foto_profil MEDIUMTEXT NULL,
  acak_opsi_jawaban TINYINT(1) NOT NULL DEFAULT 1,
  tampilkan_pembahasan TINYINT(1) NOT NULL DEFAULT 1,
  efek_suara TINYINT(1) NOT NULL DEFAULT 1,
  keluar_otomatis_menit INT NOT NULL DEFAULT 30,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_guru_email UNIQUE (email)
) ENGINE=InnoDB;

-- 2. Kelas yang diampu guru
CREATE TABLE IF NOT EXISTS kelas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(40) NOT NULL,
  tahun_ajaran VARCHAR(20) NOT NULL,
  kode_gabung VARCHAR(10) NOT NULL,
  CONSTRAINT uq_kelas_kode_gabung UNIQUE (kode_gabung),
  CONSTRAINT fk_kelas_guru
    FOREIGN KEY (guru_id) REFERENCES guru(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 3. Siswa di dalam kelas
CREATE TABLE IF NOT EXISTS siswa (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kelas_id INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  nis VARCHAR(20) NOT NULL,
  tim_default CHAR(1) NOT NULL DEFAULT 'A',
  foto_profil MEDIUMTEXT NULL,
  login_terakhir DATETIME NULL,
  CONSTRAINT uq_siswa_kelas_nis UNIQUE (kelas_id, nis),
  CONSTRAINT chk_siswa_tim_default CHECK (tim_default IN ('A', 'B', 'C', 'D')),
  CONSTRAINT fk_siswa_kelas
    FOREIGN KEY (kelas_id) REFERENCES kelas(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 4. Kuis (kumpulan soal per bab)
CREATE TABLE IF NOT EXISTS kuis (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  judul VARCHAR(150) NOT NULL,
  mapel VARCHAR(60) NOT NULL,
  bab VARCHAR(60) NULL,
  kelas_sasaran VARCHAR(40) NOT NULL,
  status ENUM('draf', 'siap') NOT NULL DEFAULT 'draf',
  CONSTRAINT fk_kuis_guru
    FOREIGN KEY (guru_id) REFERENCES guru(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 5. Soal di dalam kuis
CREATE TABLE IF NOT EXISTS soal (
  id INT AUTO_INCREMENT PRIMARY KEY,
  kuis_id INT NOT NULL,
  tipe ENUM('pilihan_ganda', 'benar_salah', 'isian') NOT NULL DEFAULT 'pilihan_ganda',
  teks TEXT NOT NULL,
  bloom ENUM('C1', 'C2', 'C3', 'C4', 'C5', 'C6') NOT NULL DEFAULT 'C3',
  kesulitan ENUM('mudah', 'sedang', 'sulit') NOT NULL DEFAULT 'sedang',
  durasi_detik INT NOT NULL DEFAULT 30,
  pembahasan TEXT NULL,
  petunjuk TEXT NULL,
  CONSTRAINT chk_soal_durasi CHECK (durasi_detik > 0),
  CONSTRAINT fk_soal_kuis
    FOREIGN KEY (kuis_id) REFERENCES kuis(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 6. Opsi jawaban untuk soal pg / bs
CREATE TABLE IF NOT EXISTS opsi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  soal_id INT NOT NULL,
  huruf CHAR(1) NOT NULL,
  teks VARCHAR(255) NOT NULL,
  is_kunci BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT chk_opsi_huruf CHECK (huruf IN ('A', 'B', 'C', 'D')),
  CONSTRAINT fk_opsi_soal
    FOREIGN KEY (soal_id) REFERENCES soal(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 7. Sesi permainan di kelas
CREATE TABLE IF NOT EXISTS sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  kuis_id INT NOT NULL,
  kelas_id INT NOT NULL,
  nama VARCHAR(100) NOT NULL,
  template ENUM('speed_clash', 'rebut_sawah') NOT NULL,
  mode ENUM('latihan', 'arena') NOT NULL DEFAULT 'latihan',
  batas_salah TINYINT NOT NULL DEFAULT 3,
  durasi_soal_detik INT NULL,
  kode_room CHAR(6) NOT NULL,
  status ENUM('draf', 'terjadwal', 'berlangsung', 'selesai') NOT NULL DEFAULT 'draf',
  jadwal DATETIME NULL,
  mulai_at DATETIME NULL,
  selesai_at DATETIME NULL,
  CONSTRAINT uq_sesi_kode_room UNIQUE (kode_room),
  CONSTRAINT fk_sesi_guru
    FOREIGN KEY (guru_id) REFERENCES guru(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sesi_kuis
    FOREIGN KEY (kuis_id) REFERENCES kuis(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_sesi_kelas
    FOREIGN KEY (kelas_id) REFERENCES kelas(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS permainan_state (
  sesi_id INT PRIMARY KEY,
  data JSON NOT NULL,
  diperbarui_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_permainan_state_sesi
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS riwayat_permainan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  permainan_ke INT NOT NULL,
  selesai_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_riwayat_sesi
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  UNIQUE KEY uq_riwayat_sesi_ke (sesi_id, permainan_ke)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS riwayat_peserta (
  id INT AUTO_INCREMENT PRIMARY KEY,
  riwayat_id INT NOT NULL,
  siswa_id INT NULL,
  nama VARCHAR(120) NOT NULL,
  tim VARCHAR(1) NULL,
  poin INT NOT NULL DEFAULT 0,
  peringkat INT NOT NULL,
  CONSTRAINT fk_riwayat_peserta
    FOREIGN KEY (riwayat_id) REFERENCES riwayat_permainan(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 8. Peserta yang mengikuti sesi
CREATE TABLE IF NOT EXISTS peserta_sesi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  siswa_id INT NOT NULL,
  tim CHAR(1) NOT NULL,
  poin INT NOT NULL DEFAULT 0,
  tereliminasi BOOLEAN NOT NULL DEFAULT FALSE,
  jumlah_salah INT NOT NULL DEFAULT 0,
  sudah_tebus BOOLEAN NOT NULL DEFAULT FALSE,
  CONSTRAINT uq_peserta_sesi UNIQUE (sesi_id, siswa_id),
  CONSTRAINT chk_peserta_tim CHECK (tim IN ('A', 'B', 'C', 'D')),
  CONSTRAINT fk_peserta_sesi
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_peserta_siswa
    FOREIGN KEY (siswa_id) REFERENCES siswa(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 9. Papan 5x5 Rebut Sawah per sesi
CREATE TABLE IF NOT EXISTS petak_sawah (
  id INT AUTO_INCREMENT PRIMARY KEY,
  sesi_id INT NOT NULL,
  baris TINYINT NOT NULL,
  kolom TINYINT NOT NULL,
  nilai INT NOT NULL,
  tim_pemilik CHAR(1) NULL,
  poin_panen INT NULL,
  CONSTRAINT uq_petak_posisi UNIQUE (sesi_id, baris, kolom),
  CONSTRAINT chk_petak_baris CHECK (baris BETWEEN 0 AND 4),
  CONSTRAINT chk_petak_kolom CHECK (kolom BETWEEN 0 AND 4),
  CONSTRAINT chk_petak_nilai CHECK (nilai IN (100, 200, 300, 500)),
  CONSTRAINT chk_petak_tim CHECK (tim_pemilik IS NULL OR tim_pemilik IN ('A', 'B', 'C', 'D')),
  CONSTRAINT fk_petak_sesi
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 10. Latihan mandiri siswa (mobile)
CREATE TABLE IF NOT EXISTS latihan (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  kuis_id INT NOT NULL,
  skor INT NOT NULL DEFAULT 0,
  mulai_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  selesai_at DATETIME NULL,
  CONSTRAINT fk_latihan_siswa
    FOREIGN KEY (siswa_id) REFERENCES siswa(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_latihan_kuis
    FOREIGN KEY (kuis_id) REFERENCES kuis(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 11. Jawaban siswa (dari sesi kelas maupun latihan mandiri)
CREATE TABLE IF NOT EXISTS jawaban (
  id INT AUTO_INCREMENT PRIMARY KEY,
  siswa_id INT NOT NULL,
  soal_id INT NOT NULL,
  opsi_id INT NULL,
  sesi_id INT NULL,
  latihan_id INT NULL,
  isian VARCHAR(255) NULL,
  benar BOOLEAN NOT NULL,
  waktu_ms INT NOT NULL DEFAULT 0,
  yakin ENUM('ragu', 'cukup', 'yakin') NOT NULL DEFAULT 'cukup',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_jawaban_siswa
    FOREIGN KEY (siswa_id) REFERENCES siswa(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jawaban_soal
    FOREIGN KEY (soal_id) REFERENCES soal(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jawaban_opsi
    FOREIGN KEY (opsi_id) REFERENCES opsi(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_jawaban_sesi
    FOREIGN KEY (sesi_id) REFERENCES sesi(id)
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT fk_jawaban_latihan
    FOREIGN KEY (latihan_id) REFERENCES latihan(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- 12. Smartboard terhubung milik guru
CREATE TABLE IF NOT EXISTS smartboard (
  id INT AUTO_INCREMENT PRIMARY KEY,
  guru_id INT NOT NULL,
  nama VARCHAR(80) NOT NULL,
  kode_pairing VARCHAR(10) NOT NULL,
  terakhir_aktif DATETIME NULL,
  CONSTRAINT uq_smartboard_kode_pairing UNIQUE (kode_pairing),
  CONSTRAINT fk_smartboard_guru
    FOREIGN KEY (guru_id) REFERENCES guru(id)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;


-- 13. Riwayat perubahan akun oleh admin
CREATE TABLE IF NOT EXISTS riwayat_admin (
  id INT AUTO_INCREMENT PRIMARY KEY,
  admin_id INT NULL,
  guru_id INT NULL,
  aksi VARCHAR(40) NOT NULL,
  detail VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_riwayat_admin_admin
    FOREIGN KEY (admin_id) REFERENCES guru(id)
    ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT fk_riwayat_admin_guru
    FOREIGN KEY (guru_id) REFERENCES guru(id)
    ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;
