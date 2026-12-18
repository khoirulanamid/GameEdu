# API DOLAN

Dokumen ini adalah kontrak API untuk web guru, smartboard, dan aplikasi mobile siswa. Setiap endpoint baru wajib ditambahkan di sini pada commit yang sama.

## Format respons

Semua respons memakai bentuk yang sama.

Berhasil:

```json
{
  "data": {},
  "pesan": "Berhasil"
}
```

Gagal:

```json
{
  "data": null,
  "pesan": "Penjelasan kesalahan"
}
```

## Autentikasi

Endpoint guru memakai header:

```http
Authorization: Bearer <token>
```

Token guru diperoleh dari `POST /api/auth/login`. Token siswa dan smartboard mempunyai peran berbeda dan tidak dapat memakai endpoint guru.

Kata sandi guru disimpan sebagai hash `scrypt$salt$hash`. Untuk membuat hash bagi data awal:

```bash
npm run hash-password --workspace=@dolan/api -- "kata-sandi"
```

## Auth

### POST /api/auth/login

Login guru.

Body:

```json
{
  "email": "guru@sekolah.sch.id",
  "password": "kata-sandi"
}
```

Berhasil (200):

```json
{
  "data": {
    "token": "eyJhbGciOi...",
    "guru": {
      "id": 1,
      "nama": "Nama Guru",
      "email": "guru@sekolah.sch.id",
      "mapel": "Matematika",
      "sekolah": "Nama Sekolah"
    }
  },
  "pesan": "Berhasil masuk"
}
```

Gagal (401): email atau kata sandi salah.

### POST /api/auth/pairing

Menghubungkan smartboard memakai `kode_pairing` dari tabel `smartboard` dan memperbarui `terakhir_aktif`.

Body:

```json
{
  "kodePairing": "ABC123"
}
```

Berhasil (200) mengembalikan token smartboard dan data smartboard. Gagal (404) bila kode tidak ditemukan.

### GET /api/auth/profil

Mengambil profil akun (`guru` atau `admin`) yang sedang login berdasarkan ID dari token JWT. Tidak menerima parameter `guru_id` dari klien dan tidak pernah mengembalikan `password_hash`. Akun berstatus `nonaktif` ditolak (`403`).

Header: `Authorization: Bearer <token>`

Berhasil (`200 OK`):

```json
{
  "data": {
    "id": 1,
    "nama": "Rahmawati Zahra",
    "email": "guru@sekolah.sch.id",
    "mapel": "Matematika",
    "sekolah": "SMA Negeri 1 Nusantara",
    "peran": "guru",
    "status": "aktif",
    "created_at": "2026-12-10T06:00:00.000Z"
  },
  "pesan": "Profil berhasil diambil"
}
```

Gagal (`401` / `403`):

```json
{
  "data": null,
  "pesan": "Akun Anda berstatus nonaktif dan tidak dapat mengakses profil"
}
```

### PUT /api/auth/profil

Mengubah profil akun pemilik token (`nama`, `mapel`, `sekolah`). Kolom `peran`, `status`, dan `email` tidak dapat diubah melalui endpoint ini, dan upaya mengirim `id` / `guru_id` akun lain ditolak (`403`).

Body:

```json
{
  "nama": "Rahmawati Zahra, S.Pd.",
  "mapel": "Matematika",
  "sekolah": "SMA Negeri 1 Nusantara"
}
```

Berhasil (`200 OK`): mengembalikan objek profil terbaru (tanpa `password_hash`) dengan `pesan: "Profil berhasil diperbarui"`.

Gagal (`400 Bad Request` — validasi / mencoba ubah `peran`/`status`/`email`):

```json
{
  "data": null,
  "pesan": "Peran, status, email, dan kata sandi tidak dapat diubah lewat endpoint profil"
}
```

### PUT /api/auth/ganti-password

Mengganti kata sandi akun pemilik token setelah memverifikasi kata sandi lama terhadap `password_hash` di database. Kata sandi baru minimal 6 karakter, harus sama dengan konfirmasi, dan tidak boleh sama dengan kata sandi lama.

Body:

```json
{
  "passwordLama": "<kata-sandi-lama>",
  "passwordBaru": "<kata-sandi-baru>",
  "konfirmasiPassword": "<kata-sandi-baru>"
}
```

Berhasil (`200 OK`):

```json
{
  "data": { "diperbarui": true },
  "pesan": "Kata sandi berhasil diperbarui"
}
```

Gagal (`400 Bad Request`):

```json
{
  "data": null,
  "pesan": "Kata sandi lama tidak sesuai"
}
```

## Sesi

Semua endpoint sesi wajib token guru. Guru hanya dapat melihat dan mengubah sesi miliknya. Kuis dan kelas yang dipilih juga harus milik guru tersebut.

### GET /api/sesi?status=

Mengambil daftar sesi. Filter `status` boleh `draf`, `terjadwal`, `berlangsung`, atau `selesai`.

### POST /api/sesi

Membuat sesi dan kode room enam digit yang unik.

Body:

```json
{
  "nama": "Pemanasan Bab 3",
  "kuisId": 1,
  "kelasId": 1,
  "template": "speed_clash",
  "mode": "latihan",
  "status": "terjadwal",
  "jadwal": "2026-12-11T00:30:00.000Z"
}
```

Nilai `template`: `speed_clash` atau `rebut_sawah`. Nilai `mode`: `latihan` atau `arena`.

### PUT /api/sesi/:id

Mengubah sesi. Field yang tidak dikirim memakai nilai lama. Kode room tidak berubah.

### DELETE /api/sesi/:id

Menghapus sesi milik guru.

## Warna Tim (Kontrak Web & Mobile)

Aplikasi mobile wajib memakai warna tim yang sama dengan `frontend/web/src/theme/tokens.js`:

| Kode | Nama | Background (`bg`) | Teks (`fg`) |
|---|---|---|---|
| `A` | Komering | `#A5B4FC` | `#1E1B4B` |
| `B` | Ogan | `#FDBA74` | `#431407` |
| `C` | Lematang | `#5EEAD4` | `#042F2E` |
| `D` | Musi | `#F9A8D4` | `#500724` |

## Arena Smartboard

Semua endpoint `/api/arena/*` wajib memakai token smartboard (`Authorization: Bearer <token-smartboard>` dari `POST /api/auth/pairing`). Kunci jawaban (`is_kunci`) dan `pembahasan` tidak pernah dikirim pada endpoint ini.

### GET /api/arena/sesi

Mengambil daftar sesi milik guru pemilik smartboard dengan status `berlangsung`, `terjadwal`, atau `selesai`.

Berhasil (200):

```json
{
  "data": [
    {
      "id": 1,
      "kuisId": 1,
      "kelasId": 1,
      "nama": "Pemanasan Bab 3",
      "template": "speed_clash",
      "mode": "arena",
      "kodeRoom": "482913",
      "status": "terjadwal",
      "jadwal": "2026-12-11T00:30:00.000Z",
      "mulaiAt": null,
      "selesaiAt": null,
      "namaKuis": "Bangun Datar",
      "mapel": "Matematika",
      "bab": "Bab 3",
      "namaKelas": "XI IPA 2",
      "jumlahPeserta": 5,
      "jumlahSoal": 10
    }
  ],
  "pesan": "Daftar sesi arena berhasil diambil"
}
```

### GET /api/arena/sesi/:id

Mengambil detail sesi untuk tampilan smartboard: informasi sesi, daftar `peserta`, daftar `soal` beserta `opsi` **tanpa `is_kunci`**, dan papan `petakSawah` 5×5 (untuk `rebut_sawah`).

Gagal (404): sesi tidak ditemukan atau bukan milik guru smartboard.

## Mobile (Aplikasi Siswa)

Semua endpoint `/api/mobile/*` wajib token siswa (`Authorization: Bearer <token-siswa>`), kecuali `POST /api/mobile/masuk`. Kunci jawaban tidak pernah dikirim sebelum jawaban diperiksa, dan skor dihitung di server.

### POST /api/mobile/masuk

Siswa masuk dengan `kodeKelas` (`kelas.kode_gabung`) dan `nis`, lalu mengembalikan token siswa berdurasi 12 jam.

Body:

```json
{
  "kodeKelas": "KLS-7Q2",
  "nis": "20261040"
}
```

Berhasil (200):

```json
{
  "data": {
    "token": "eyJhbGciOi...",
    "siswa": {
      "id": 41,
      "nama": "Rara Anggraini",
      "nis": "20261040",
      "kelasId": 2,
      "kelas": "XI IPA 2",
      "tim": "A"
    }
  },
  "pesan": "Berhasil masuk"
}
```

Gagal (400): `Kode kelas dan NIS wajib diisi`.
Gagal (404): `Kode kelas atau NIS tidak ditemukan`.

### GET /api/mobile/beranda

Mengambil profil siswa, sesi yang sedang `berlangsung` atau `terjadwal` di kelasnya, ringkasan `statistik`, dan 5 `latihanTerakhir`.

Berhasil (200):

```json
{
  "data": {
    "siswa": {
      "id": 41,
      "nama": "Rara Anggraini",
      "nis": "20261040",
      "kelasId": 2,
      "kelas": "XI IPA 2",
      "tim": "A"
    },
    "sesiBerlangsung": [
      {
        "id": 1,
        "nama": "Speed Clash Bangun Datar",
        "template": "speed_clash",
        "mode": "arena",
        "kodeRoom": "482913",
        "status": "berlangsung",
        "jadwal": null,
        "mulaiAt": "2026-12-10T04:00:00.000Z",
        "judulKuis": "Bangun Datar",
        "mapel": "Matematika"
      }
    ],
    "statistik": {
      "totalLatihan": 3,
      "rataRataSkor": 85,
      "totalJawaban": 30,
      "akurasiPersen": 87,
      "poinSesi": 1200
    },
    "latihanTerakhir": [
      {
        "id": 9,
        "kuisId": 1,
        "judul": "Bangun Datar",
        "mapel": "Matematika",
        "bab": "Bab 3",
        "skor": 90,
        "mulaiAt": "2026-12-09T09:00:00.000Z",
        "selesaiAt": "2026-12-09T09:08:00.000Z"
      }
    ]
  },
  "pesan": "Beranda siswa berhasil diambil"
}
```

### POST /api/mobile/sesi/gabung

Siswa bergabung ke room sesi menggunakan `kodeRoom`. Baris `peserta_sesi` dibuat otomatis dengan `tim` (`siswa.tim_default`) dan `poin` awal `0`. Pemanggilan ulang bersifat idempoten (mengembalikan data peserta yang sudah terdaftar).

Body:

```json
{
  "kodeRoom": "482913"
}
```

Berhasil (201 baru / 200 sudah terdaftar):

```json
{
  "data": {
    "sesi": {
      "id": 1,
      "nama": "Speed Clash Bangun Datar",
      "template": "speed_clash",
      "mode": "arena",
      "kodeRoom": "482913",
      "status": "berlangsung",
      "jadwal": null,
      "mulaiAt": "2026-12-10T04:00:00.000Z",
      "judulKuis": "Bangun Datar",
      "mapel": "Matematika"
    },
    "peserta": {
      "id": 14,
      "sesiId": 1,
      "siswaId": 41,
      "tim": "A",
      "namaTim": "Komering",
      "poin": 0,
      "tereliminasi": false
    }
  },
  "pesan": "Berhasil bergabung ke room"
}
```

Gagal (400): `Kode room wajib diisi` atau `Sesi tidak tersedia atau sudah selesai`.
Gagal (403): `Sesi ini bukan untuk kelas kamu`.
Gagal (404): `Kode room tidak ditemukan`.

### GET /api/mobile/latihan

Mengambil daftar kuis berstatus `siap` dari guru pengampu kelas siswa, beserta jumlah soal dan skor percobaan terakhir.

Berhasil (200):

```json
{
  "data": [
    {
      "id": 1,
      "judul": "Bangun Datar",
      "mapel": "Matematika",
      "bab": "Bab 3",
      "kelasSasaran": "XI",
      "jumlahSoal": 10,
      "skorTerakhir": 80,
      "terakhirDikerjakan": "2026-12-09T09:08:00.000Z"
    }
  ],
  "pesan": "Daftar latihan berhasil diambil"
}
```

### POST /api/mobile/latihan/:kuisId/mulai

Memulai percobaan latihan mandiri baru di tabel `latihan` dan mengembalikan daftar soal + opsi **tanpa `is_kunci` dan tanpa `pembahasan`**.

Berhasil (201):

```json
{
  "data": {
    "percobaan": {
      "id": 15,
      "kuisId": 1,
      "skor": 0,
      "mulaiAt": "2026-12-10T04:30:00.000Z"
    },
    "kuis": {
      "id": 1,
      "judul": "Bangun Datar",
      "mapel": "Matematika",
      "bab": "Bab 3"
    },
    "soal": [
      {
        "id": 5,
        "nomor": 1,
        "tipe": "pilihan_ganda",
        "teks": "Berapakah jumlah sisi persegi?",
        "bloom": "C1",
        "kesulitan": "mudah",
        "durasiDetik": 30,
        "opsi": [
          { "id": 17, "huruf": "A", "teks": "3" },
          { "id": 18, "huruf": "B", "teks": "4" },
          { "id": 19, "huruf": "C", "teks": "5" },
          { "id": 20, "huruf": "D", "teks": "6" }
        ]
      }
    ]
  },
  "pesan": "Percobaan latihan dimulai"
}
```

Gagal (400): `Kuis ini belum memiliki soal`.
Gagal (404): `Kuis latihan tidak ditemukan atau belum siap`.

### POST /api/mobile/latihan/percobaan/:id/jawab

Mengirim satu jawaban siswa beserta tingkat keyakinan (`ragu`, `cukup`, atau `yakin`). Server memeriksa kebenaran jawaban, menyimpan ke tabel `jawaban` (`latihan_id` terisi, `sesi_id = NULL`), memperbarui skor `latihan`, dan mengembalikan kunci + pembahasan **setelah jawaban disimpan**.

Body (pilihan ganda / benar-salah):

```json
{
  "soalId": 5,
  "opsiId": 18,
  "waktuMs": 4200,
  "yakin": "yakin"
}
```

Body (isian singkat):

```json
{
  "soalId": 6,
  "isian": "360",
  "waktuMs": 5500,
  "yakin": "cukup"
}
```

Berhasil (201):

```json
{
  "data": {
    "jawabanId": 102,
    "soalId": 5,
    "benar": true,
    "kunci": {
      "opsiId": 18,
      "huruf": "B",
      "teks": "4"
    },
    "pembahasan": "Persegi memiliki 4 sisi sama panjang.",
    "totalSoal": 10,
    "terjawab": 1,
    "jumlahBenar": 1,
    "nilai": 10,
    "selesai": false
  },
  "pesan": "Jawaban benar"
}
```

Gagal (400): validasi `yakin`, `opsiId`, `isian`, atau percobaan sudah selesai.
Gagal (404): percobaan atau soal tidak ditemukan.
Gagal (409): `Soal ini sudah dijawab pada percobaan ini`.

### GET /api/mobile/latihan/percobaan/:id/hasil

Menghitung nilai akhir (0–100), akurasi per level Bloom (`C1`–`C6`), daftar nomor soal yang salah beserta pembahasan, serta indikasi miskonsepsi (`yakin` tetapi salah).

Berhasil (200):

```json
{
  "data": {
    "percobaan": {
      "id": 15,
      "kuisId": 1,
      "judulKuis": "Bangun Datar",
      "mapel": "Matematika",
      "bab": "Bab 3",
      "mulaiAt": "2026-12-10T04:30:00.000Z",
      "selesaiAt": "2026-12-10T04:35:00.000Z"
    },
    "nilai": 80,
    "totalSoal": 10,
    "terjawab": 10,
    "jumlahBenar": 8,
    "jumlahSalah": 2,
    "akurasiBloom": [
      { "bloom": "C1", "total": 4, "benar": 4, "persenBenar": 100 },
      { "bloom": "C2", "total": 4, "benar": 3, "persenBenar": 75 },
      { "bloom": "C3", "total": 2, "benar": 1, "persenBenar": 50 }
    ],
    "nomorSalah": [
      {
        "nomor": 7,
        "soalId": 11,
        "teks": "Keliling persegi dengan sisi 9 cm adalah...",
        "bloom": "C3",
        "yakin": "yakin",
        "jawabanSiswa": "A. 18",
        "kunci": "C. 36",
        "pembahasan": "Keliling persegi = 4 × sisi = 36 cm."
      }
    ],
    "miskonsepsi": [
      { "nomor": 7, "soalId": 11, "bloom": "C3" }
    ]
  },
  "pesan": "Hasil latihan berhasil diambil"
}
```

Gagal (404): `Percobaan latihan tidak ditemukan`.

### GET /api/mobile/peringkat?periode=minggu

Mengambil peringkat siswa dan peringkat tim (`A`–`D`) di kelas siswa yang sedang login. Parameter `periode` mendukung `minggu` (7 hari terakhir, default), `bulan` (30 hari terakhir), atau `semua`.

Berhasil (200):

```json
{
  "data": {
    "periode": "minggu",
    "kelas": {
      "id": 2,
      "nama": "XI IPA 2"
    },
    "peringkatSiswa": [
      {
        "peringkat": 1,
        "id": 41,
        "nama": "Rara Anggraini",
        "nis": "20261040",
        "tim": "A",
        "namaTim": "Komering",
        "poinSesi": 1200,
        "poinLatihan": 180,
        "totalPoin": 1380,
        "adalahSaya": true
      }
    ],
    "peringkatTim": [
      {
        "peringkat": 1,
        "tim": "A",
        "namaTim": "Komering",
        "jumlahSiswa": 5,
        "totalPoin": 4200,
        "poinSesi": 3500,
        "poinLatihan": 700
      }
    ]
  },
  "pesan": "Peringkat berhasil diambil"
}
```

Gagal (400): `Filter periode harus minggu, bulan, atau semua`.

## Modul Kuis & Bank Soal (Guru)

Seluruh endpoint di bawah ini dilindungi middleware `authGuru`. Guru hanya dapat membaca, menambah, mengubah, dan menghapus kuis maupun soal miliknya sendiri (`kuis.guru_id === req.guru.id`).

---

### 1. GET `/api/kuis`

Mengambil daftar semua kuis milik guru yang sedang login beserta ringkasan jumlah soal, sebaran level Bloom, dan sebaran tingkat kesulitan.

**Header:** `Authorization: Bearer <token_guru>`

**Berhasil (`200 OK`):**
```json
{
  "data": [
    {
      "id": 1,
      "guru_id": 1,
      "judul": "Bangun Datar Kelas VII",
      "mapel": "Matematika",
      "bab": "Bab 3 · Bangun Datar",
      "kelas_sasaran": "VII",
      "status": "siap",
      "jumlah_soal": 8,
      "sebaran_bloom": {
        "c1_c2": 3,
        "c3": 3,
        "c4_c6": 2
      },
      "sebaran_kesulitan": {
        "mudah": 3,
        "sedang": 3,
        "sulit": 2
      }
    }
  ],
  "pesan": "Daftar kuis berhasil diambil"
}
```

**Gagal (`401 Unauthorized`):**
```json
{
  "data": null,
  "pesan": "Token tidak valid atau belum login"
}
```

---

### 2. POST `/api/kuis`

Membuat kuis baru milik guru yang sedang login.

**Body Request:**
```json
{
  "judul": "Sistem Gerak Manusia",
  "mapel": "Biologi",
  "bab": "Bab 2 · Sistem Gerak",
  "kelas_sasaran": "VIII",
  "status": "draf"
}
```

**Aturan validasi:**
- `judul`: wajib, string 1–150 karakter.
- `mapel`: wajib, string 1–60 karakter.
- `bab`: wajib, string 1–60 karakter.
- `kelas_sasaran`: wajib, string 1–10 karakter.
- `status`: opsional (default `"draf"`), hanya boleh `"draf"` atau `"siap"`.

**Berhasil (`201 Created`):**
```json
{
  "data": {
    "id": 4,
    "guru_id": 1,
    "judul": "Sistem Gerak Manusia",
    "mapel": "Biologi",
    "bab": "Bab 2 · Sistem Gerak",
    "kelas_sasaran": "VIII",
    "status": "draf",
    "jumlah_soal": 0,
    "sebaran_bloom": {
      "c1_c2": 0,
      "c3": 0,
      "c4_c6": 0
    },
    "sebaran_kesulitan": {
      "mudah": 0,
      "sedang": 0,
      "sulit": 0
    }
  },
  "pesan": "Kuis tersimpan"
}
```

**Gagal (`400 Bad Request` — validasi gagal):**
```json
{
  "data": null,
  "pesan": "Status kuis harus bernilai draf atau siap"
}
```

---

### 3. GET `/api/kuis/:id`

Mengambil detail satu kuis beserta seluruh soal dan opsi jawabannya. Hanya dapat diakses oleh guru pemilik kuis.

**Berhasil (`200 OK`):**
```json
{
  "data": {
    "id": 1,
    "guru_id": 1,
    "judul": "Bangun Datar Kelas VII",
    "mapel": "Matematika",
    "bab": "Bab 3 · Bangun Datar",
    "kelas_sasaran": "VII",
    "status": "siap",
    "soal": [
      {
        "id": 10,
        "kuis_id": 1,
        "tipe": "pilihan_ganda",
        "teks": "Berapakah keliling persegi dengan sisi 5 cm?",
        "bloom": "C3",
        "kesulitan": "mudah",
        "durasi_detik": 30,
        "pembahasan": "Keliling persegi = 4 x sisi = 4 x 5 = 20 cm.",
        "opsi": [
          { "id": 31, "soal_id": 10, "huruf": "A", "teks": "10 cm", "is_kunci": false },
          { "id": 32, "soal_id": 10, "huruf": "B", "teks": "15 cm", "is_kunci": false },
          { "id": 33, "soal_id": 10, "huruf": "C", "teks": "20 cm", "is_kunci": true },
          { "id": 34, "soal_id": 10, "huruf": "D", "teks": "25 cm", "is_kunci": false }
        ]
      }
    ]
  },
  "pesan": "Detail kuis berhasil diambil"
}
```

**Gagal (`403 Forbidden` — kuis milik guru lain):**
```json
{
  "data": null,
  "pesan": "Anda tidak memiliki akses ke kuis ini"
}
```

**Gagal (`404 Not Found`):**
```json
{
  "data": null,
  "pesan": "Kuis tidak ditemukan"
}
```

---

### 4. PUT `/api/kuis/:id`

Mengubah data kuis milik guru yang sedang login.

**Body Request:**
```json
{
  "judul": "Bangun Datar Kelas VII (Revisi)",
  "mapel": "Matematika",
  "bab": "Bab 3 · Bangun Datar",
  "kelas_sasaran": "VII",
  "status": "siap"
}
```

**Berhasil (`200 OK`):**
```json
{
  "data": {
    "id": 1,
    "guru_id": 1,
    "judul": "Bangun Datar Kelas VII (Revisi)",
    "mapel": "Matematika",
    "bab": "Bab 3 · Bangun Datar",
    "kelas_sasaran": "VII",
    "status": "siap"
  },
  "pesan": "Kuis diperbarui"
}
```

**Gagal (`400 Bad Request` / `403 Forbidden` / `404 Not Found`):**
```json
{
  "data": null,
  "pesan": "Judul kuis wajib diisi"
}
```

---

### 5. DELETE `/api/kuis/:id`

Menghapus kuis milik guru beserta seluruh soal dan opsi di dalamnya dalam satu transaksi database.

**Berhasil (`200 OK`):**
```json
{
  "data": { "id": 1 },
  "pesan": "Kuis dihapus"
}
```

**Gagal (`403 Forbidden` — kuis milik guru lain):**
```json
{
  "data": null,
  "pesan": "Anda tidak memiliki akses ke kuis ini"
}
```

**Gagal (`404 Not Found`):**
```json
{
  "data": null,
  "pesan": "Kuis tidak ditemukan"
}
```

---

### 6. POST `/api/soal`

Menambahkan soal baru beserta opsinya ke dalam satu kuis milik guru. Penyimpanan tabel `soal` dan `opsi` dilakukan dalam **satu transaksi SQL** agar tidak pernah ada data setengah tersimpan.

**Aturan validasi:**
- `kuis_id`: wajib integer positif dan harus dimiliki oleh guru yang sedang login.
- `tipe`: wajib, salah satu dari `"pilihan_ganda"`, `"benar_salah"`, `"isian"`.
- `teks`: wajib, string tidak kosong.
- `bloom`: wajib, salah satu dari `"C1"`, `"C2"`, `"C3"`, `"C4"`, `"C5"`, `"C6"`.
- `kesulitan`: wajib, salah satu dari `"mudah"`, `"sedang"`, `"sulit"`.
- `durasi_detik`: wajib bilangan bulat antara `5` sampai `600`.
- `pembahasan`: opsional (string).
- `opsi`:
  - **`pilihan_ganda`**: wajib tepat 4 opsi (`A`, `B`, `C`, `D`) dengan teks tidak kosong (maks 255 karakter) dan **tepat satu** opsi memiliki `is_kunci: true`.
  - **`benar_salah`**: wajib tepat 2 opsi (`A`, `B`) dengan teks tidak kosong (maks 255 karakter) dan **tepat satu** opsi memiliki `is_kunci: true`.
  - **`isian`**: sesuai ERD, kunci jawaban disimpan pada tabel `opsi` sebagai 1 baris dengan `huruf: "A"`, `teks: "<jawaban benar>"`, dan `is_kunci: true`.

**Contoh Request (`pilihan_ganda`):**
```json
{
  "kuis_id": 1,
  "tipe": "pilihan_ganda",
  "teks": "Luas persegi panjang dengan panjang 12 cm dan lebar 5 cm adalah...",
  "bloom": "C3",
  "kesulitan": "mudah",
  "durasi_detik": 30,
  "pembahasan": "Luas = p x l = 12 x 5 = 60 cm².",
  "opsi": [
    { "huruf": "A", "teks": "34 cm²", "is_kunci": false },
    { "huruf": "B", "teks": "60 cm²", "is_kunci": true },
    { "huruf": "C", "teks": "17 cm²", "is_kunci": false },
    { "huruf": "D", "teks": "120 cm²", "is_kunci": false }
  ]
}
```

**Contoh Request (`benar_salah`):**
```json
{
  "kuis_id": 1,
  "tipe": "benar_salah",
  "teks": "Semua sisi persegi memiliki panjang yang sama.",
  "bloom": "C1",
  "kesulitan": "mudah",
  "durasi_detik": 20,
  "pembahasan": "Persegi memiliki 4 sisi sama panjang dan 4 sudut siku-siku.",
  "opsi": [
    { "huruf": "A", "teks": "Benar", "is_kunci": true },
    { "huruf": "B", "teks": "Salah", "is_kunci": false }
  ]
}
```

**Contoh Request (`isian`):**
```json
{
  "kuis_id": 1,
  "tipe": "isian",
  "teks": "Berapakah jumlah sudut pada bangun datar segitiga?",
  "bloom": "C1",
  "kesulitan": "mudah",
  "durasi_detik": 25,
  "pembahasan": "Segitiga memiliki 3 sisi dan 3 sudut.",
  "opsi": [
    { "huruf": "A", "teks": "3", "is_kunci": true }
  ]
}
```

**Berhasil (`201 Created`):**
```json
{
  "data": {
    "id": 12,
    "kuis_id": 1,
    "tipe": "pilihan_ganda",
    "teks": "Luas persegi panjang dengan panjang 12 cm dan lebar 5 cm adalah...",
    "bloom": "C3",
    "kesulitan": "mudah",
    "durasi_detik": 30,
    "pembahasan": "Luas = p x l = 12 x 5 = 60 cm².",
    "opsi": [
      { "id": 41, "soal_id": 12, "huruf": "A", "teks": "34 cm²", "is_kunci": false },
      { "id": 42, "soal_id": 12, "huruf": "B", "teks": "60 cm²", "is_kunci": true },
      { "id": 43, "soal_id": 12, "huruf": "C", "teks": "17 cm²", "is_kunci": false },
      { "id": 44, "soal_id": 12, "huruf": "D", "teks": "120 cm²", "is_kunci": false }
    ]
  },
  "pesan": "Soal tersimpan"
}
```

**Gagal (`400 Bad Request` — kunci jawaban 0 atau lebih dari 1):**
```json
{
  "data": null,
  "pesan": "Harus ada tepat satu kunci jawaban"
}
```

**Gagal (`400 Bad Request` — level Bloom atau tipe tidak valid):**
```json
{
  "data": null,
  "pesan": "Level Bloom harus berada di rentang C1 sampai C6"
}
```

**Gagal (`403 Forbidden` — menambah soal ke kuis milik guru lain):**
```json
{
  "data": null,
  "pesan": "Anda tidak memiliki akses ke kuis ini"
}
```

---

### 7. PUT `/api/soal/:id`

Mengubah soal beserta opsi jawabannya dalam satu transaksi SQL.

**Body Request:** sama seperti `POST /api/soal` (jika `kuis_id` diubah, kuis tujuan juga harus milik guru yang sama).

**Berhasil (`200 OK`):**
```json
{
  "data": {
    "id": 12,
    "kuis_id": 1,
    "tipe": "pilihan_ganda",
    "teks": "Luas persegi panjang dengan panjang 12 cm dan lebar 6 cm adalah...",
    "bloom": "C3",
    "kesulitan": "sedang",
    "durasi_detik": 35,
    "pembahasan": "Luas = 12 x 6 = 72 cm².",
    "opsi": [
      { "id": 45, "soal_id": 12, "huruf": "A", "teks": "36 cm²", "is_kunci": false },
      { "id": 46, "soal_id": 12, "huruf": "B", "teks": "72 cm²", "is_kunci": true },
      { "id": 47, "soal_id": 12, "huruf": "C", "teks": "18 cm²", "is_kunci": false },
      { "id": 48, "soal_id": 12, "huruf": "D", "teks": "60 cm²", "is_kunci": false }
    ]
  },
  "pesan": "Soal diperbarui"
}
```

**Gagal (`400 Bad Request` / `403 Forbidden` / `404 Not Found`):**
```json
{
  "data": null,
  "pesan": "Harus ada tepat satu kunci jawaban"
}
```

---

### 8. DELETE `/api/soal/:id`

Menghapus satu soal beserta semua opsinya dalam satu transaksi SQL.

**Berhasil (`200 OK`):**
```json
{
  "data": { "id": 12 },
  "pesan": "Soal dihapus"
}
```

**Gagal (`403 Forbidden` — soal milik guru lain):**
```json
{
  "data": null,
  "pesan": "Anda tidak memiliki akses ke soal ini"
}
```

**Gagal (`404 Not Found`):**
```json
{
  "data": null,
  "pesan": "Soal tidak ditemukan"
}
```

## Kelas & Siswa (Anggota 3)

Semua endpoint di bawah ini membutuhkan token guru (`authGuru`). Guru hanya dapat membaca atau mengubah kelas beserta siswa di dalam kelas miliknya sendiri.

### GET /api/kelas

Mengambil daftar seluruh kelas milik guru yang sedang login, beserta jumlah siswa per kelas.

**Header**: `Authorization: Bearer <token_guru>`

**Berhasil (200)**:

```json
{
  "data": [
    {
      "id": 1,
      "guru_id": 1,
      "nama": "XI IPA 2",
      "tahun_ajaran": "2026/2027",
      "kode_gabung": "KLS-7Q2",
      "jumlah_siswa": 12
    }
  ],
  "pesan": "Daftar kelas berhasil dimuat"
}
```

**Gagal (401)**:

```json
{
  "data": null,
  "pesan": "Token tidak valid atau tidak ditemukan"
}
```

---

### POST /api/kelas

Membuat kelas baru untuk guru yang login. Nilai `kode_gabung` dibuat otomatis dan unik (`KLS-XXX`).

**Header**: `Authorization: Bearer <token_guru>`

**Body**:

```json
{
  "nama": "XII IPA 1",
  "tahun_ajaran": "2026/2027"
}
```

**Berhasil (201)**:

```json
{
  "data": {
    "id": 3,
    "guru_id": 1,
    "nama": "XII IPA 1",
    "tahun_ajaran": "2026/2027",
    "kode_gabung": "KLS-9T5",
    "jumlah_siswa": 0
  },
  "pesan": "Kelas berhasil dibuat"
}
```

**Gagal (400)**:

```json
{
  "data": null,
  "pesan": "Nama kelas dan tahun ajaran wajib diisi"
}
```

---

### PUT /api/kelas/:id

Mengubah nama kelas dan tahun ajaran kelas milik guru.

**Header**: `Authorization: Bearer <token_guru>`

**Body**:

```json
{
  "nama": "XI IPA 2 Unggulan",
  "tahun_ajaran": "2026/2027"
}
```

**Berhasil (200)**:

```json
{
  "data": {
    "id": 1,
    "guru_id": 1,
    "nama": "XI IPA 2 Unggulan",
    "tahun_ajaran": "2026/2027",
    "kode_gabung": "KLS-7Q2",
    "jumlah_siswa": 12
  },
  "pesan": "Kelas berhasil diperbarui"
}
```

**Gagal (403 / 404)**:

```json
{
  "data": null,
  "pesan": "Anda tidak memiliki akses ke kelas ini"
}
```

---

### DELETE /api/kelas/:id

Menghapus kelas milik guru (menghapus pula data siswa, sesi, dan jawaban terkait sesuai foreign key cascade).

**Header**: `Authorization: Bearer <token_guru>`

**Berhasil (200)**:

```json
{
  "data": {
    "id": 3
  },
  "pesan": "Kelas berhasil dihapus"
}
```

**Gagal (404)**:

```json
{
  "data": null,
  "pesan": "Kelas tidak ditemukan"
}
```

---

### GET /api/kelas/:id/siswa

Mengambil daftar siswa pada satu kelas milik guru.

**Header**: `Authorization: Bearer <token_guru>`

**Berhasil (200)**:

```json
{
  "data": [
    {
      "id": 1,
      "kelas_id": 1,
      "nama": "Rara Anggraini",
      "nis": "20261040",
      "tim_default": "A",
      "login_terakhir": "2026-12-08T01:15:00.000Z"
    }
  ],
  "pesan": "Daftar siswa berhasil dimuat"
}
```

**Gagal (403 / 404)**:

```json
{
  "data": null,
  "pesan": "Kelas tidak ditemukan"
}
```

---

### POST /api/kelas/:id/siswa

Menambahkan siswa baru ke dalam kelas. `nis` harus unik dalam satu kelas yang sama, dan `tim_default` hanya boleh `A`, `B`, `C`, atau `D`.

**Header**: `Authorization: Bearer <token_guru>`

**Body**:

```json
{
  "nama": "Budi Santoso",
  "nis": "20261060",
  "tim_default": "B"
}
```

**Berhasil (201)**:

```json
{
  "data": {
    "id": 21,
    "kelas_id": 1,
    "nama": "Budi Santoso",
    "nis": "20261060",
    "tim_default": "B",
    "login_terakhir": null
  },
  "pesan": "Siswa berhasil ditambahkan"
}
```

**Gagal (400 / 409)**:

```json
{
  "data": null,
  "pesan": "NIS sudah terdaftar di kelas ini"
}
```

---

### PUT /api/siswa/:id

Mengubah data siswa (`nama`, `nis`, `tim_default`) pada kelas milik guru.

**Header**: `Authorization: Bearer <token_guru>`

**Body**:

```json
{
  "nama": "Budi Santoso",
  "nis": "20261060",
  "tim_default": "C"
}
```

**Berhasil (200)**:

```json
{
  "data": {
    "id": 21,
    "kelas_id": 1,
    "nama": "Budi Santoso",
    "nis": "20261060",
    "tim_default": "C",
    "login_terakhir": null
  },
  "pesan": "Data siswa berhasil diperbarui"
}
```

**Gagal (400 / 403 / 404 / 409)**:

```json
{
  "data": null,
  "pesan": "tim_default hanya boleh bernilai A, B, C, atau D"
}
```

---

### DELETE /api/siswa/:id

Menghapus satu siswa dari kelas milik guru.

**Header**: `Authorization: Bearer <token_guru>`

**Berhasil (200)**:

```json
{
  "data": {
    "id": 21
  },
  "pesan": "Siswa berhasil dihapus"
}
```

**Gagal (404)**:

```json
{
  "data": null,
  "pesan": "Siswa tidak ditemukan"
}
```

---

## Laporan (Anggota 3)

### GET /api/laporan/kelas/:id

Mengambil rekap capaian kelas per level Bloom (`C1`–`C6`), ringkasan partisipasi & akurasi HOTS, daftar pola miskonsepsi (*yakin tapi salah*), siswa yang perlu perhatian, serta soal paling sulit beserta pengecoh terbanyak dari tabel `jawaban`.

Mendukung query opsional `?kuisId=<id>` untuk menyaring jawaban berdasarkan satu kuis tertentu dan `?mulai=YYYY-MM-DD&selesai=YYYY-MM-DD` untuk menyaring jawaban serta sesi selesai pada rentang tanggal tersebut (tanggal selesai tidak termasuk). Query lama `?periode=YYYY-MM` tetap didukung untuk satu bulan. Tanpa rentang, laporan mencakup semua waktu.

**Header**: `Authorization: Bearer <token_guru>`

**Berhasil (200)**:

```json
{
  "data": {
    "kelas": {
      "id": 1,
      "nama": "XI IPA 2",
      "tahun_ajaran": "2026/2027",
      "kode_gabung": "KLS-7Q2"
    },
    "ringkasan": {
      "total_sesi": 1,
      "total_siswa": 12,
      "siswa_aktif": 7,
      "partisipasi_persen": 58,
      "total_jawaban": 34,
      "akurasi_persen": 56,
      "akurasi_hots": 31,
      "total_miskonsepsi": 8
    },
    "per_bloom": [
      {
        "bloom": "C1",
        "persen_benar": 83,
        "jumlah_benar": 5,
        "jumlah_jawaban": 6,
        "jumlah_miskonsepsi": 0
      },
      {
        "bloom": "C4",
        "persen_benar": 29,
        "jumlah_benar": 2,
        "jumlah_jawaban": 7,
        "jumlah_miskonsepsi": 4
      }
    ],
    "miskonsepsi": [
      {
        "soal_id": 4,
        "teks": "Tabungan naik Rp5.000 per minggu dari saldo awal Rp20.000...",
        "bloom": "C4",
        "jumlah_jawaban": 7,
        "jumlah_miskonsepsi": 4
      }
    ],
    "siswa_perhatian": [
      {
        "id": 7,
        "nama": "Intan Permata",
        "nis": "20261046",
        "tim_default": "C",
        "jumlah_jawaban": 0,
        "akurasi_persen": null,
        "jumlah_miskonsepsi": 0
      }
    ],
    "soal_sulit": [
      {
        "soal_id": 4,
        "teks": "Tabungan naik Rp5.000 per minggu dari saldo awal Rp20.000...",
        "tipe": "pg",
        "bloom": "C4",
        "persen_benar": 29,
        "jumlah_jawaban": 7,
        "jumlah_miskonsepsi": 4,
        "pengecoh_terbanyak": "Minggu ke-20"
      }
    ]
  },
  "pesan": "Rekap laporan kelas berhasil dimuat"
}
```

**Gagal (400 / 403 / 404)**:

```json
{
  "data": null,
  "pesan": "Kelas tidak ditemukan"
}
```


## Admin Kelola Guru

Semua endpoint berikut wajib memakai token admin pada header
`Authorization: Bearer <token>`. Token guru ditolak dengan HTTP 403.
Respons tidak pernah mengembalikan `password_hash`.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/admin/guru` | Daftar akun admin dan guru |
| GET | `/api/admin/guru/riwayat?limit=20` | Riwayat perubahan akun oleh admin |
| POST | `/api/admin/guru` | Tambah akun guru |
| PUT | `/api/admin/guru/:id` | Ubah nama, email, mapel, sekolah, dan peran |
| PUT | `/api/admin/guru/:id/status` | Ubah status `aktif` atau `nonaktif` |
| PUT | `/api/admin/guru/:id/reset-password` | Reset kata sandi akun |

Contoh tambah akun:

```json
{
  "nama": "Guru Baru",
  "email": "baru@sekolah.sch.id",
  "password": "sandi-baru-123",
  "mapel": "Matematika",
  "sekolah": "SMA Negeri 1",
  "peran": "guru"
}
```

Email harus unik. Kata sandi baru dan kata sandi reset minimal 8 karakter,
lalu disimpan sebagai hash scrypt. Admin tidak dapat menonaktifkan atau
menurunkan peran akunnya sendiri. Tambah, ubah, ubah status, dan reset kata sandi dicatat ke tabel `riwayat_admin`.

## Riwayat perubahan

- 10 Des 2026: fondasi API, login guru, pairing smartboard, dan CRUD sesi dibuat.
- 10 Des 2026: endpoint `/api/mobile/*` (8 endpoint siswa) dan `/api/arena/*` (2 endpoint smartboard) ditambahkan beserta kontrak warna tim A–D.
- 10 Des 2026: endpoint kuis/soal, kelas/siswa, dan laporan digabungkan ke API utama.
- 18 Des 2026: endpoint admin `/api/admin/guru` untuk kelola akun guru ditambahkan.

### Smartboard milik guru

- `GET /api/smartboard` mengambil smartboard milik guru yang login.
- `POST /api/smartboard` dengan `{ "nama": "Smartboard ruang XI IPA 2" }` membuat smartboard dan kode pairing unik.
- `DELETE /api/smartboard/:id` memutuskan smartboard milik guru yang login.
- `DELETE /api/auth/akun` dengan `{ "password": "..." }` menghapus akun guru yang login setelah kata sandi diverifikasi.

- `PUT /api/auth/foto-profil` dengan `{ "fotoProfil": "data:image/png;base64,..." }` menyimpan foto profil ke akun guru (maksimal 1 MB).

- `PUT /api/auth/acak-opsi` dengan `{ "aktif": true }` mengatur pengacakan urutan opsi jawaban pada latihan mobile.

- `POST /api/auth/pairing-sementara` membuat kode smartboard sementara yang berlaku 60 detik.
- `GET /api/auth/pairing-sementara/:kode` memeriksa apakah guru sudah menghubungkan kode tersebut.
- `POST /api/auth/login-smartboard` masuk ke smartboard memakai email dan kata sandi guru.
