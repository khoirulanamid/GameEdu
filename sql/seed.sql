-- Seed data DOLAN
-- Minimal sesuai dokumen: 1 guru, 2 kelas, 3 kuis, 20 siswa
-- Ditambah data pendukung (soal, opsi, sesi, peserta_sesi, latihan, jawaban, smartboard)

-- 1. Akun guru dan admin demo (1 guru contoh + 1 admin contoh)
-- Hash kata sandi dibuat dengan npm run hash-password --workspace=@dolan/api.
-- Kata sandi demo disampaikan lewat jalur internal kelompok dan wajib diganti sebelum produksi.
INSERT INTO guru (id, nama, email, password_hash, mapel, sekolah, peran, status) VALUES
  (1, 'Rahmawati Zahra', 'guru@sekolah.sch.id', 'scrypt$e76316e2c3b5e9d8d809ad9d45b6823e$c20c3f3024e3d0d574656c530a00c2ecf412318c257f8d1bd84b18c35c420678290a6baac0de54e13566937349c777250ea4edb9ac8e5c8117560bbfb9a7f303', 'Matematika', 'SMA Negeri 1 Nusantara', 'guru', 'aktif'),
  (2, 'Admin GameEdu', 'admin@sekolah.sch.id', 'scrypt$babf5ad391d601a694da1b6a9271a54b$9a5d855fd869b4f905dbf918301d7eaee5a21da6002f20cea8a29fe023fd54a4a8fbdda90786148f4d49c7d6fad9ff2b9f98bf11cbe2c1ecb2fcf2e7a44083ac', NULL, 'SMA Negeri 1 Nusantara', 'admin', 'aktif');

-- 2. Kelas (2 kelas)
INSERT INTO kelas (id, guru_id, nama, tahun_ajaran, kode_gabung) VALUES
  (1, 1, 'XI IPA 2', '2026/2027', 'KLS-7Q2'),
  (2, 1, 'X IPA 1', '2026/2027', 'KLS-4M8');

-- 3. Siswa (20 siswa: 12 di XI IPA 2, 8 di X IPA 1)
INSERT INTO siswa (id, kelas_id, nama, nis, tim_default, login_terakhir) VALUES
  (1,  1, 'Rara Anggraini',   '20261040', 'A', '2026-12-08 08:15:00'),
  (2,  1, 'Dimas Saputra',    '20261041', 'B', '2026-12-08 08:16:00'),
  (3,  1, 'Salsabila Putri',  '20261042', 'C', '2026-12-08 08:17:00'),
  (4,  1, 'Fajar Ramadhan',   '20261043', 'D', '2026-12-01 09:00:00'),
  (5,  1, 'Nadia Kusuma',     '20261044', 'A', '2026-12-08 08:18:00'),
  (6,  1, 'Bagas Pratama',    '20261045', 'B', '2026-12-08 08:19:00'),
  (7,  1, 'Intan Permata',    '20261046', 'C', NULL),
  (8,  1, 'Rizky Maulana',    '20261047', 'D', '2026-12-08 08:20:00'),
  (9,  1, 'Aulia Azzahra',    '20261048', 'A', '2026-12-08 08:21:00'),
  (10, 1, 'Reza Alfarizi',    '20261049', 'B', '2026-12-08 08:22:00'),
  (11, 1, 'Putri Maharani',   '20261050', 'C', '2026-12-08 08:23:00'),
  (12, 1, 'Ilham Nugroho',    '20261051', 'D', '2026-12-08 08:24:00'),
  (13, 2, 'Nabila Safitri',   '20262001', 'A', '2026-12-07 10:05:00'),
  (14, 2, 'Galih Prasetyo',   '20262002', 'B', '2026-12-07 10:06:00'),
  (15, 2, 'Tiara Puspita',    '20262003', 'C', '2026-12-07 10:07:00'),
  (16, 2, 'Yoga Pratama',     '20262004', 'D', NULL),
  (17, 2, 'Dewi Lestari',     '20262005', 'A', '2026-12-07 10:08:00'),
  (18, 2, 'Hendra Wijaya',    '20262006', 'B', '2026-12-07 10:09:00'),
  (19, 2, 'Citra Amelia',     '20262007', 'C', '2026-12-07 10:10:00'),
  (20, 2, 'Rama Hidayat',     '20262008', 'D', '2026-12-07 10:11:00');

-- 4. Kuis (3 kuis)
INSERT INTO kuis (id, guru_id, judul, mapel, bab, kelas_sasaran, status) VALUES
  (1, 1, 'Bab 3 · Barisan dan Deret',   'Matematika', 'Bab 3', 'XI IPA 2', 'siap'),
  (2, 1, 'Bab 1 · Fungsi Kuadrat',      'Matematika', 'Bab 1', 'X IPA 1',  'siap'),
  (3, 1, 'Bab 2 · Sistem Persamaan',    'Matematika', 'Bab 2', 'X IPA 1',  'draf');

-- 5. Soal pendukung untuk laporan Bloom (C1-C5)
INSERT INTO soal (id, kuis_id, tipe, teks, bloom, kesulitan, durasi_detik, pembahasan, petunjuk) VALUES
  (1, 1, 'pilihan_ganda', 'Suku pertama pada barisan aritmetika 3, 7, 11, 15, ... adalah?', 'C1', 'mudah', 20, 'Suku pertama (U1) adalah bilangan paling awal yaitu 3.', 'Lihat bilangan paling awal pada barisan.'),
  (2, 1, 'benar_salah', 'Pada barisan 2, 6, 18, 54, ..., rasio antar suku berturut-turut adalah 3.', 'C2', 'mudah', 25, 'Benar, karena 6/2 = 18/6 = 54/18 = 3.', 'Bagi suku sesudahnya dengan suku sebelumnya.'),
  (3, 1, 'pilihan_ganda', 'Jumlah 10 suku pertama deret 2 + 4 + 6 + ... adalah?', 'C3', 'sedang', 30, 'S10 = 10/2 * (2*2 + 9*2) = 5 * 22 = 110.', 'Pakai rumus jumlah n suku pertama, S10.'),
  (4, 1, 'pilihan_ganda', 'Tabungan naik Rp5.000 per minggu dari saldo awal Rp20.000. Pada minggu keberapa tabungan mencapai Rp100.000?', 'C4', 'sulit', 45, 'Un = 20.000 + (n - 1)*5.000 = 100.000 -> n - 1 = 16 -> n = 17.', 'Pakai Un = a + (n-1)b, lalu cari n.'),
  (5, 1, 'pilihan_ganda', 'Model mana yang paling tepat untuk pertumbuhan bakteri yang membelah diri dua kali lipat setiap jam?', 'C5', 'sulit', 45, 'Pertumbuhan dengan faktor pengali tetap mengikuti barisan/deret geometri.', 'Pertumbuhan berlipat dengan faktor tetap, bukan bertambah tetap.'),
  (6, 1, 'isian', 'Tentukan beda (b) dari barisan aritmetika 5, 9, 13, 17, ...', 'C3', 'sedang', 30, 'Beda = 9 - 5 = 4.', 'Kurangkan suku kedua dengan suku pertama.');

-- 6. Opsi jawaban. Soal 6 isian: satu baris kunci, tidak ditampilkan ke siswa
INSERT INTO opsi (id, soal_id, huruf, teks, is_kunci) VALUES
  (1,  1, 'A', '3',  TRUE),
  (2,  1, 'B', '4',  FALSE),
  (3,  1, 'C', '7',  FALSE),
  (4,  1, 'D', '11', FALSE),

  (5,  2, 'A', 'Benar', TRUE),
  (6,  2, 'B', 'Salah', FALSE),

  (7,  3, 'A', '100', FALSE),
  (8,  3, 'B', '110', TRUE),
  (9,  3, 'C', '120', FALSE),
  (10, 3, 'D', '90',  FALSE),

  (11, 4, 'A', 'Minggu ke-16', FALSE),
  (12, 4, 'B', 'Minggu ke-17', TRUE),
  (13, 4, 'C', 'Minggu ke-20', FALSE),
  (14, 4, 'D', 'Minggu ke-15', FALSE),

  (15, 5, 'A', 'Aritmetika', FALSE),
  (16, 5, 'B', 'Geometri',   TRUE),
  (17, 5, 'C', 'Konstan',    FALSE),
  (18, 5, 'D', 'Linier',     FALSE),

  (19, 6, 'A', '4',          TRUE);

-- 7. Sesi permainan (1 selesai di XI IPA 2, 1 terjadwal di X IPA 1)
INSERT INTO sesi (id, guru_id, kuis_id, kelas_id, nama, template, mode, kode_room, status, jadwal, mulai_at, selesai_at) VALUES
  (1, 1, 1, 1, 'Rebut Sawah Barisan & Deret', 'rebut_sawah', 'arena', '482913', 'selesai', '2026-11-28 08:00:00', '2026-11-28 08:02:00', '2026-11-28 08:35:00'),
  (2, 1, 2, 2, 'Speed Clash Fungsi Kuadrat',  'speed_clash', 'latihan', '591204', 'terjadwal', '2026-12-12 09:00:00', NULL, NULL);

-- 8. Peserta sesi 1
INSERT INTO peserta_sesi (sesi_id, siswa_id, tim, poin, tereliminasi) VALUES
  (1, 1, 'A', 420, FALSE),
  (1, 2, 'B', 380, FALSE),
  (1, 3, 'C', 350, FALSE),
  (1, 4, 'D', 240, FALSE),
  (1, 5, 'A', 410, FALSE),
  (1, 6, 'B', 190, TRUE),
  (1, 8, 'D', 230, FALSE);

-- 9. Contoh petak sawah 5x5 untuk sesi 1 (sebagian terisi)
INSERT INTO petak_sawah (sesi_id, baris, kolom, nilai, tim_pemilik) VALUES
  (1, 0, 0, 100, 'A'),
  (1, 0, 1, 200, 'B'),
  (1, 1, 1, 300, 'C'),
  (1, 2, 2, 500, 'A'),
  (1, 3, 4, 200, NULL);

-- 10. Latihan mandiri siswa (mobile) untuk uji jawaban dengan latihan_id
INSERT INTO latihan (id, siswa_id, kuis_id, skor, mulai_at, selesai_at) VALUES
  (1, 1, 1, 83, '2026-11-25 19:00:00', '2026-11-25 19:12:00'),
  (2, 13, 2, 75, '2026-11-26 16:00:00', '2026-11-26 16:10:00');

-- 11. Jawaban siswa (dari sesi_id=1 dan latihan_id=1..2)
-- Mencakup variasi benar/salah, isian (opsi_id NULL), dan yakin-tapi-salah (miskonsepsi)
INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin) VALUES
  -- C1 (tinggi)
  (1, 1, 1, 1, NULL, NULL, TRUE,  3200, 'yakin'),
  (2, 1, 1, 1, NULL, NULL, TRUE,  4100, 'yakin'),
  (3, 1, 1, 1, NULL, NULL, TRUE,  3800, 'cukup'),
  (5, 1, 1, 1, NULL, NULL, TRUE,  2900, 'yakin'),
  (6, 1, 2, 1, NULL, NULL, FALSE, 1800, 'ragu'),
  (8, 1, 1, 1, NULL, NULL, TRUE,  4500, 'yakin'),

  -- C2 (cukup tinggi)
  (1, 2, 5, 1, NULL, NULL, TRUE,  4200, 'yakin'),
  (2, 2, 5, 1, NULL, NULL, TRUE,  5000, 'cukup'),
  (3, 2, 5, 1, NULL, NULL, TRUE,  4800, 'yakin'),
  (4, 2, 6, 1, NULL, NULL, FALSE, 3100, 'yakin'),
  (5, 2, 5, 1, NULL, NULL, TRUE,  4400, 'yakin'),
  (8, 2, 5, 1, NULL, NULL, TRUE,  5200, 'cukup'),

  -- C3 (sedang, termasuk isian dengan opsi_id = NULL dan latihan_id = 1)
  (1, 3, 8,    1, NULL, NULL, TRUE,  8500,  'yakin'),
  (2, 3, 8,    1, NULL, NULL, TRUE,  9200,  'cukup'),
  (3, 3, 7,    1, NULL, NULL, FALSE, 6400,  'yakin'),
  (4, 3, 7,    1, NULL, NULL, FALSE, 7100,  'cukup'),
  (6, 3, 10,   1, NULL, NULL, FALSE, 1900,  'ragu'),
  (8, 3, 8,    1, NULL, NULL, TRUE,  10500, 'yakin'),
  (1, 6, NULL, NULL, 1, '4',  TRUE,  6000,  'yakin'),
  (5, 6, NULL, 1, NULL, '4',  TRUE,  7200,  'yakin'),
  (6, 6, NULL, 1, NULL, '5',  FALSE, 1700,  'ragu'),

  -- C4 (rendah, banyak miskonsepsi yakin-tapi-salah memilih opsi 13 "Minggu ke-20")
  (1, 4, 12, 1, NULL, NULL, TRUE,  18000, 'yakin'),
  (2, 4, 13, 1, NULL, NULL, FALSE, 12500, 'yakin'),
  (3, 4, 13, 1, NULL, NULL, FALSE, 14200, 'yakin'),
  (4, 4, 11, 1, NULL, NULL, FALSE, 11000, 'ragu'),
  (5, 4, 12, 1, NULL, NULL, TRUE,  19500, 'cukup'),
  (6, 4, 13, 1, NULL, NULL, FALSE, 1900,  'yakin'),
  (8, 4, 13, 1, NULL, NULL, FALSE, 13800, 'yakin'),

  -- C5 (paling rendah)
  (1, 5, 16, 1, NULL, NULL, TRUE,  21000, 'cukup'),
  (2, 5, 15, 1, NULL, NULL, FALSE, 15400, 'yakin'),
  (3, 5, 15, 1, NULL, NULL, FALSE, 16200, 'cukup'),
  (4, 5, 15, 1, NULL, NULL, FALSE, 9800,  'ragu'),
  (5, 5, 16, 1, NULL, NULL, TRUE,  22000, 'yakin'),
  (8, 5, 15, 1, NULL, NULL, FALSE, 14100, 'yakin'),

  -- Data latihan siswa kelas 2 (X IPA 1) agar laporan kelas 2 juga terisi
  (13, 1, 1, NULL, 2, NULL, TRUE, 3500, 'yakin'),
  (13, 4, 13, NULL, 2, NULL, FALSE, 12000, 'yakin');

-- 12. Smartboard (1 perangkat)
INSERT INTO smartboard (id, guru_id, nama, kode_pairing, terakhir_aktif) VALUES
  (1, 1, 'Smartboard Ruang XI IPA 2', 'SB-1024', '2026-12-08 08:00:00');
