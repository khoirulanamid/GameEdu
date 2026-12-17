-- Migrasi aman untuk database lama DOLAN: tambah kolom peran dan status pada tabel guru.
-- Kompatibel dengan MySQL 8.0+ (memakai INFORMATION_SCHEMA, tanpa DROP/TRUNCATE/DELETE).
-- Aman dijalankan ulang (idempoten).

SET @db_aktif = DATABASE();

-- 1. Tambah kolom peran jika belum ada
SET @ada_peran = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_aktif
    AND TABLE_NAME = 'guru'
    AND COLUMN_NAME = 'peran'
);
SET @sql_peran = IF(
  @ada_peran = 0,
  "ALTER TABLE guru ADD COLUMN peran ENUM('admin', 'guru') NOT NULL DEFAULT 'guru' AFTER sekolah",
  "SELECT 'Kolom peran sudah ada pada tabel guru, dilewati.' AS info_migrasi"
);
PREPARE stmt_peran FROM @sql_peran;
EXECUTE stmt_peran;
DEALLOCATE PREPARE stmt_peran;

-- 2. Tambah kolom status jika belum ada
SET @ada_status = (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = @db_aktif
    AND TABLE_NAME = 'guru'
    AND COLUMN_NAME = 'status'
);
SET @sql_status = IF(
  @ada_status = 0,
  "ALTER TABLE guru ADD COLUMN status ENUM('aktif', 'nonaktif') NOT NULL DEFAULT 'aktif' AFTER peran",
  "SELECT 'Kolom status sudah ada pada tabel guru, dilewati.' AS info_migrasi"
);
PREPARE stmt_status FROM @sql_status;
EXECUTE stmt_status;
DEALLOCATE PREPARE stmt_status;

-- 3. Pastikan seluruh data lama memiliki peran 'guru' dan status 'aktif' secara eksplisit
UPDATE guru
SET peran = 'guru'
WHERE peran IS NULL OR peran = '';

UPDATE guru
SET status = 'aktif'
WHERE status IS NULL OR status = '';

-- 4. Tetapkan satu akun admin yang disepakati secara sadar (jika sudah ada di tabel guru)
UPDATE guru
SET peran = 'admin',
    status = 'aktif'
WHERE email = 'admin@sekolah.sch.id';
