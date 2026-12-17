<p align="center">
  <img src="docs/logo.png" width="320" alt="Logo GameEdu — Main sambil mikir">
</p>

# Final Project — GameEdu
## Platform Game Edukasi Web, Smartboard, dan Mobile Terintegrasi

**Demo langsung:** https://khoirulanamid.github.io/GameEdu/ (GitHub Pages, branch `gh-pages`)
**Status:** Milestone 1 selesai dan dikumpulkan 26 Nov 2026; Milestone 2 selesai digabung ke `main` dan dikumpulkan 3 Des 2026. Backend, database, API mobile, dan integrasi frontend DOLAN sudah digabung ke `main`; realtime server menunggu starter kit dosen.

**Mata Kuliah:** Pemrograman Web II
**Dosen Pembimbing:** Uli Rizki, M.Kom
**Program Studi:** Informatika — Fakultas Sains dan Teknologi
**Universitas:** Universitas Nurul Huda
**Kelas:** 2024 – INF C2, Semester 5
**Repository:** https://github.com/khoirulanamid/GameEdu (Public)

---

## Nama Kelompok

**Kelompok GameEdu**

| No | Nama | NIM | Peran |
|----|------|-----|-------|
| 1 | Khoirul Anam | 2455202037 | Anggota |
| 2 | Daryanto | 2455202099 | Anggota |
| 3 | Dinda Puspita Ayu | 2455202087 | Anggota |
| 4 | Yayah Tri Marpuah | 2455202077 | Anggota |

---

## 1. Pendahuluan

GameEdu adalah aplikasi game edukasi yang dibuat untuk membantu pendidik
atau tutor melaksanakan pembelajaran interaktif. Guru mengatur soal dan
kuis yang akan ditugaskan, siswa menjawab soal secara individu maupun
kelompok, dan interaksi di kelas ditampilkan melalui smartboard.

Milestone 1 adalah tahap fondasi proyek ini. Pada tahap ini kelompok
membentuk tim, membuat proyek baru bernama GameEdu, menyimpannya dalam
satu repository publik yang dapat digunakan untuk kolaborasi, dan membuat
tampilan web untuk guru sebagai tampilan pertama yang dinilai. Login,
database, dan permainan yang dapat dimainkan bersama adalah pekerjaan
milestone berikutnya, bukan tuntutan Milestone 1.

Milestone 2 adalah tahap penyelesaian template tampilan PWA. Pada tahap
ini kelompok melanjutkan template sesuai desain: Bank Soal ditata ulang
menjadi kartu kuis per bab, Tambah Soal mendukung tiga tipe soal, ada
halaman Kuis Baru, Sesi Game dengan wizard Buat Sesi, serta tiga halaman
tambahan Kelas & Siswa, Laporan, dan Pengaturan. Semua halaman sudah
digabung ke branch `main` dan dapat dibuka langsung melalui demo di atas.

**Tujuan Milestone 1:**

1. Membentuk kelompok beranggotakan 4 mahasiswa.
2. Membuat proyek baru bernama GameEdu dalam satu repository publik.
3. Menyusun proyek sebagai monorepo agar frontend, backend, dan SQL
   terpisah dan mudah dirawat.
4. Membuat tampilan web untuk guru (Dashboard dan Tambah Soal).

**Tujuan Milestone 2:**

1. Menata ulang Bank Soal menjadi kartu kuis per bab dengan bar level Bloom.
2. Memperbarui Tambah Soal: tiga tipe soal (pilihan ganda, benar-salah, isian singkat) dan pilihan kuis.
3. Membuat halaman Kuis Baru, Sesi Game, dan wizard Buat Sesi.
4. Menambah halaman Kelas & Siswa, Laporan, dan Pengaturan.
5. Menerbitkan demo web melalui GitHub Pages.

---

## 2. Gambaran Platform

GameEdu dirancang sebagai Progressive Web Application (PWA), yaitu
aplikasi web yang dapat dibuka di browser dan dipasang seperti aplikasi
di perangkat.

| Tampilan | Pengguna | Fungsi Utama |
|----------|----------|--------------|
| Web | Guru | Mengatur soal dan kuis yang akan ditugaskan |
| Smartboard | Guru dan Siswa | Media interaktif di kelas |
| Mobile | Siswa | Menjawab soal, individu maupun kelompok |

Contoh materi pada tampilan yang diberikan dosen adalah matematika
bangun datar: pemahaman (mengenali sisi dan titik sudut) di smartboard,
dan penerapan (menemukan bentuk di sekitar kita) di mobile. Contoh
tersebut dipakai sebagai isi contoh pada template.

**Isi Dashboard Guru:**

- Dashboard — ringkasan bank soal, mode permainan, soal terbaru, dan sebaran soal.
- Bank Soal — kartu kuis per bab dengan bar level Bloom, tabel soal per kuis, dan tombol "Pakai di sesi".
- Tambah Soal — tiga tipe soal (pilihan ganda, benar-salah, isian singkat) dengan pilihan kuis.
- Kuis Baru — membuat dan mengedit kuis (nama, mapel, kelas, deskripsi, status Siap/Draf).
- Sesi Game — daftar sesi (Berlangsung/Terjadwal/Selesai/Draf) dan wizard Buat Sesi 3 langkah.
- Kelas & Siswa — mengelola kelas, kode bergabung, dan daftar siswa dengan tim default.
- Laporan — capaian kelas per level Bloom, siswa yang perlu perhatian, dan soal paling sulit.
- Pengaturan — profil guru, smartboard terhubung, dan preferensi game.

### Tampilan Web Guru (Milestone 1)

![Dashboard Guru](docs/screenshots/dashboard.png)
*Dashboard Guru — ringkasan bank soal, mode permainan, soal terbaru, dan sebaran soal.*

![Bank Soal](docs/screenshots/bank-soal.png)
*Bank Soal — daftar soal semua mata pelajaran dengan cari, filter mapel/kelas/tingkat, edit, dan hapus dengan konfirmasi.*

![Tambah Soal](docs/screenshots/tambah-soal.png)
*Tambah Soal — identitas soal (mapel, bab, kelas, materi, tingkat, level Bloom, durasi) dan isi soal dengan jawaban benar.*

### Tampilan Web Guru (Milestone 2)

![Bank Soal Milestone 2](docs/screenshots/bank-soal-m2.png)
*Bank Soal — kartu kuis per bab dengan bar level Bloom dan tabel soal per kuis.*

![Sesi Game Milestone 2](docs/screenshots/sesi-game-m2.png)
*Sesi Game — ringkasan sesi dan daftar 5 sesi contoh dengan nama kuis masing-masing.*

![Kelas dan Siswa Milestone 2](docs/screenshots/kelas-siswa-m2.png)
*Kelas & Siswa — daftar kelas dengan kode bergabung dan tabel siswa.*

![Laporan Milestone 2](docs/screenshots/laporan-m2.png)
*Laporan — grafik akurasi per level Bloom dan daftar siswa yang perlu perhatian.*

![Pengaturan Milestone 2](docs/screenshots/pengaturan-m2.png)
*Pengaturan — profil guru, smartboard terhubung, dan preferensi game.*

---

## 3. Keputusan Teknologi

| Keputusan | Pilihan | Alasan |
|-----------|---------|--------|
| Library antarmuka | React 18 | Dashboard guru dan arena memakai React; kerangka smartboard/mobile memakai TypeScript |
| Build tool frontend | Vite 5 | Cepat dan merupakan cara standar membuat proyek React baru |
| Struktur proyek | Monorepo Opsi B: `frontend/` + `backend/` + `sql/` | Frontend, backend, dan SQL masing-masing punya folder sendiri |
| Backend | Node + Express | API di `backend/api/`, satu `npm install` untuk semua workspace |
| Database | MySQL 8.0 | Schema dan seed ada di `sql/schema.sql` dan `sql/seed.sql` |
| Routing frontend | react-router-dom 6 | Berpindah halaman Dashboard, Soal, Kelas, Sesi, dan Laporan |
| Data sekarang | MySQL melalui REST API | Dashboard guru, arena, dan API mobile membaca data dari backend |
| Demo online | GitHub Pages, branch `gh-pages` | Build web diterbitkan ke branch `gh-pages`; workflow deploy otomatis tiap push ke `main` masih disiapkan |

**Aturan pemisah yang dipegang kelompok:**

- Frontend tidak mengakses database secara langsung. Semua panggilan API
  dari `frontend/web/` melewati `frontend/web/src/services/api.js`, dan
  koneksi Socket.io melewati `frontend/web/src/services/socket.js`.
- Backend tidak mengimpor komponen React. Route, controller, dan model API
  ada di `backend/api/src/`.
- Schema dan seed database ada di `sql/schema.sql` dan `sql/seed.sql`.
  Query SQL aplikasi berada di `backend/api/src/models/`.

---

## 4. Struktur Folder

```text
GameEdu/
├── package.json                 # workspaces dan perintah root
├── docker-compose.yml           # MySQL + phpMyAdmin lokal (pengembangan saja)
├── docs/                        # API.md, EVENTS.md, Postman, panduan, screenshots/
├── .gitignore  .nvmrc           # Node 20
├── frontend/
│   ├── web/                     # dashboard guru /guru dan arena /arena
│   │   ├── .env.example
│   │   └── src/
│   │       ├── router.jsx
│   │       ├── layouts/         # GuruLayout dan ArenaLayout
│   │       ├── pages/guru/      # login, beranda, bank soal, sesi, kelas, laporan
│   │       ├── pages/arena/     # pairing, beranda, Speed Clash, Rebut Sawah
│   │       ├── components/      # komponen guru dan arena
│   │       ├── services/        # api.js dan socket.js
│   │       ├── hooks/           # useArena.js
│   │       └── theme/tokens.js  # warna tim A-D
│   ├── smartboard/              # kerangka frontend smartboard
│   └── mobile/                  # kerangka frontend mobile
├── backend/
│   └── api/                     # REST API Express + MySQL, port 3000
│       ├── .env.example
│       ├── scripts/             # migrate, seed, hash password
│       ├── test/
│       └── src/
│           ├── config/          # koneksi MySQL
│           ├── middleware/      # auth guru, auth siswa, error handler
│           ├── routes/
│           ├── controllers/
│           ├── models/
│           └── realtime/        # daftar event; handler server menunggu starter kit
├── sql/
│   ├── schema.sql               # 12 tabel DOLAN
│   └── seed.sql                 # data awal
└── README.md
```

---

## 5. Pembagian Tugas

Tabel berikut adalah catatan pembagian tugas Milestone 1 dan 2.

| No | Peran | Anggota | Tugas |
|----|-------|---------|-------|
| 1 | Repository dan Integrasi | Khoirul Anam | Membuat repository publik, mengundang collaborator, menggabungkan Pull Request, menguji alur guru dan backend, merapikan repository, mengumpulkan link di Classroom |
| 2 | Frontend Web Guru — Dashboard dan Soal | Daryanto | Halaman Dashboard (statistik dan mulai cepat) dan Daftar Soal (tabel, filter mapel/kelas/tingkat, edit, hapus dengan konfirmasi); memastikan 8 soal contoh tampil |
| 3 | Frontend Web Guru — Tambah Soal dan Data | Dinda Puspita Ayu | Formulir Tambah Soal (pertanyaan, 4 pilihan, jawaban benar, mapel, bab, kelas, materi, tingkat, level Bloom, durasi, pembahasan), validasi, penyimpanan localStorage, dan tipe Soal |
| 4 | Backend, SQL, Smartboard, dan Mobile | Yayah Tri Marpuah | Backend (health dan soal, repository, migrate/seed), SQL (migrasi 001–003 dan seed), kerangka Smartboard dan Mobile, serta komponen `packages/ui/` |

Setiap anggota bekerja pada foldernya masing-masing agar tidak terjadi
konflik. Jika perlu mengubah file milik anggota lain, anggota tersebut
memberi tahu pemiliknya terlebih dahulu di grup kelompok.

### Pembagian Tugas Milestone 2

| No | Peran | Anggota | Tugas |
|----|-------|---------|-------|
| 1 | Kuis Baru dan Integrasi | Khoirul Anam | Formulir Kuis Baru (buat/edit), tipe Kuis/SesiGame di `packages/types/`, ID kuis resmi, dan penggabungan semua branch ke `main` |
| 2 | Bank Soal | Daryanto | Kartu kuis per bab dengan bar level Bloom, tabel soal per kuis, dan tombol "Pakai di sesi" |
| 3 | Tambah Soal v2 | Dinda Puspita Ayu | Tiga tipe soal (pilihan ganda, benar-salah, isian singkat) dan dropdown pilih kuis |
| 4 | Sesi Game dan Buat Sesi | Yayah Tri Marpuah | Daftar sesi dengan ringkasan status dan wizard Buat Sesi 3 langkah |

Tiga halaman tambahan — Kelas & Siswa, Laporan, dan Pengaturan —
juga sudah digabung ke `main` pada 3 Des 2026, sehingga tidak ada
lagi halaman placeholder di sidebar.

---

## 6. Tahapan Pengerjaan

### Tahap 1 — Bentuk kelompok dan sepakati aturan

Membentuk kelompok 4 orang dan menyepakati nama
repository `GameEdu`, visibility Public, branch utama `main`, serta
struktur Opsi B.

**Hasil akhir:** kelompok resmi terbentuk.

### Tahap 2 — Buat repository GitHub

Salah satu anggota membuat repository `GameEdu` (Public) dan mengundang 3 anggota
lain sebagai Collaborator. Setiap anggota melakukan `git clone` dan
memeriksa aksesnya dengan `git pull`.

**Hasil akhir:** satu repository publik dan keempat anggota dapat clone.

### Tahap 3 — Pasang struktur monorepo

Menyalin struktur folder GameEdu ke repository, lalu setiap anggota
menjalankan `npm install` dan `npm run dev:web` untuk memastikan
Dashboard terbuka tanpa error. Perintah `npm run build:web` dan
`npm run build:backend` diperiksa sebelum push.

**Hasil akhir:** struktur monorepo masuk ke branch `main`.

### Tahap 4 — Kerjakan bagian masing-masing

Setiap anggota mengerjakan bagiannya sesuai Tabel Pembagian Tugas pada
Bab 5, pada branch `fitur/<nama-fitur>`, lalu membuat Pull Request yang
diperiksa satu anggota lain sebelum digabungkan ke `main`.

**Hasil akhir:** setiap halaman dan lapisan selesai pada branch-nya.

### Tahap 5 — Integrasi dan uji bersama

Menggabungkan semua branch ke `main`, lalu menguji alur guru dari awal
sampai akhir: membuka Dashboard, melihat soal contoh, menambah soal
baru, memeriksa soal tersebut muncul di Daftar Soal, memuat ulang
browser, mengedit satu soal, dan menghapus satu soal (dengan
konfirmasi). Backend diperiksa melalui
`GET /api/health` yang harus menjawab format `{ data, pesan }`.

**Hasil akhir:** alur guru dan backend kerangka berjalan tanpa error.

### Tahap 6 — Rapikan repository sebelum pengumpulan

Memastikan `node_modules/`, `dist/`, dan `backend/api/.env` tidak ikut
ter-commit, README sudah lengkap, dan push terakhir ke `main` sudah
merupakan hasil yang telah diuji.

**Hasil akhir:** repository bersih dan siap dinilai.

### Tahap 7 — Kumpulkan link di Classroom

Salah satu anggota menyalin link repository dan mengumpulkannya pada tugas
Milestone 1 di Google Classroom, lalu memeriksa status tugas sudah
berubah menjadi sudah diserahkan.

**Hasil akhir:** link repository publik GameEdu sudah terkumpul.

### Tahap Milestone 2 — Menyelesaikan template tampilan PWA

Setiap anggota membuat branch `fitur/<nama-fitur>` dari `main`,
mengerjakan bagiannya sesuai tabel Milestone 2 di atas, lalu push
minimal 1 commit perubahan. Keempat branch digabung ke `main`
pada 3 Des 2026 (Kuis Baru, Bank Soal, Tambah Soal v2, Sesi Game),
diikuti tiga halaman tambahan (Kelas & Siswa, Laporan, Pengaturan).
Build diperiksa dengan `npm run build:web`, tiap halaman baru
diperiksa tampilannya di browser, lalu build web diterbitkan ke
GitHub Pages melalui branch `gh-pages`.

**Hasil akhir:** semua halaman sidebar sudah halaman sungguhan dan
demo dapat dibuka di https://khoirulanamid.github.io/GameEdu/.

---

## 7. Aturan Kolaborasi Git

1. Selalu `git pull` di branch `main` sebelum membuat branch baru.
2. Satu branch untuk satu pekerjaan, contoh: `fitur/layout-dashboard`,
   `fitur/bank-soal`, `fitur/sesi-game`, `fitur/kelas-laporan`.
3. Commit sedikit demi sedikit dengan pesan yang menjelaskan isinya,
   contoh: `feat: tambah tabel bank soal dan filter materi`.
4. Setelah selesai, push branch dan buat Pull Request ke `main`.
   Minimal satu anggota lain memeriksa perubahan itu sebelum digabung.
5. Tidak ada yang push langsung ke `main` dan tidak ada force push.
6. Jika terjadi konflik, jangan memaksa. Tunjukkan pesan error-nya
   di grup kelompok dan selesaikan bersama.
7. Folder `node_modules/` dan `dist/` tidak boleh ikut ter-commit.

---

## 8. Cara Menjalankan Proyek

Demo lama Milestone 2: https://khoirulanamid.github.io/GameEdu/

Struktur sekarang:

- `frontend/web/` — dashboard guru dan arena smartboard
- `frontend/smartboard/` — kerangka frontend smartboard
- `frontend/mobile/` — kerangka frontend mobile
- `backend/api/` — API Express, port 3000
- `sql/schema.sql` dan `sql/seed.sql` — database di root

```bash
git clone https://github.com/khoirulanamid/GameEdu.git
cd GameEdu
npm install

# Salin contoh konfigurasi, lalu sesuaikan dengan MySQL masing-masing
cp backend/api/.env.example backend/api/.env
cp frontend/web/.env.example frontend/web/.env

# Buat database baru + 12 tabel dan isi data awal
npm run db:setup

# Atau jika database lama sudah berisi data (menambah kolom peran & status tanpa menghapus data):
npm run db:migrate:akun
# Alternatif SQL manual di MySQL: mysql -u root -p dolan < sql/migration-admin-akun-guru.sql

# Terminal pertama: backend
npm run dev:backend

# Terminal kedua: frontend guru dan arena
npm run dev:web
```

Buka `http://localhost:5173/login` untuk guru dan
`http://localhost:5173/arena` untuk smartboard.

Akun contoh dibuat oleh `npm run db:seed`:
- Guru contoh (`peran: guru`, `status: aktif`): `guru@sekolah.sch.id` (kata sandi demo disampaikan melalui jalur internal kelompok).
- Admin contoh (`peran: admin`, `status: aktif`): `admin@sekolah.sch.id` (kata sandi demo disampaikan melalui jalur internal kelompok).
- Peringatan: wajib mengganti kata sandi, menonaktifkan, atau menghapus akun contoh sebelum aplikasi dipakai produksi.

File `.env` tidak ikut di-push. Isi `DB_HOST`, `DB_PORT`, `DB_USER`,
`DB_PASS`, dan `DB_NAME` di `backend/api/.env` sesuai MySQL masing-masing.
`JWT_SECRET` diisi teks acak panjang dan rahasia. `CORS_ORIGIN` diisi
alamat frontend, misalnya `http://localhost:5173`.

Catatan: perintah `npm run dev` tidak tersedia di folder utama. Backend
dijalankan dengan `npm run dev:backend` dan frontend dengan
`npm run dev:web` pada terminal terpisah.

### Jika error modul atau frontend blank putih

Setelah `git pull`, error modul atau halaman frontend blank putih biasanya
terjadi karena `node_modules` lama tidak cocok dengan kode terbaru. Hapus
folder `node_modules` di folder utama, lalu jalankan lagi `npm install`.
Jangan memperbarui modul satu per satu secara manual karena versinya bisa
tidak cocok. Setelah itu restart backend dan frontend, lalu refresh browser.

---

## 9. Checklist Milestone 1

- [x] Kelompok 4 orang sudah terbentuk.
- [x] Repository `GameEdu` berstatus Public dan keempat anggota menjadi collaborator.
- [x] `npm install` dan `npm run dev:web` berjalan di laptop masing-masing anggota.
- [x] Dashboard Guru tampil (soal, sesi, kelas, siswa, laporan).
- [x] Tambah Soal dapat menyimpan dan muncul di Daftar Soal.
- [x] `npm run build:web` dan `npm run build:backend` berhasil.
- [x] `GET /api/health` menjawab format `{ data, pesan }`.
- [x] README lengkap dan `node_modules/`, `dist/`, `backend/api/.env` tidak ter-push.
- [x] Link repository sudah dikumpulkan di Google Classroom.

## 10. Checklist Milestone 2

- [x] Bank Soal ditata ulang menjadi kartu kuis per bab dengan bar level Bloom.
- [x] Tambah Soal mendukung tiga tipe soal dan pilihan kuis.
- [x] Halaman Kuis Baru, Sesi Game, dan wizard Buat Sesi selesai.
- [x] Halaman Kelas & Siswa, Laporan, dan Pengaturan selesai; tidak ada lagi halaman placeholder.
- [x] `npm run build:web` berhasil dan semua halaman baru diperiksa di browser.
- [x] Demo online di https://khoirulanamid.github.io/GameEdu/ (GitHub Pages, branch `gh-pages`).
- [x] Link demo dan repository dikumpulkan di Google Classroom 3 Des 2026.

---

## Penutup

Milestone 1 diselesaikan pada fondasi dan Milestone 2 menyelesaikan
template tampilan. Setelah itu GameEdu dilanjutkan sebagai DOLAN:
backend Express, database MySQL, API mobile, dashboard guru, dan arena
smartboard sudah terhubung.

Realtime server Socket.io masih menunggu starter kit dosen. Klien
smartboard, hook arena, dan dokumentasi event sudah disiapkan di
`frontend/web/src/services/socket.js`, `frontend/web/src/hooks/useArena.js`,
dan `docs/EVENTS.md`.

## DOLAN

DOLAN adalah kelanjutan GameEdu. Frontend ada di `frontend/web/`,
`frontend/smartboard/`, dan `frontend/mobile/`; API ada di `backend/api/`;
schema dan seed ada di `sql/`; dokumentasi ada di `docs/`.

Yang sudah tersedia: API Express di port 3000, login guru dengan JWT,
pairing smartboard, CRUD sesi, kuis/soal, kelas/siswa, laporan, API mobile
siswa, dashboard guru `/guru`, arena `/arena`, serta dokumentasi
`docs/API.md` dan `docs/EVENTS.md`.

Menjalankan DOLAN mengikuti bagian **8. Cara Menjalankan Proyek** di atas.
