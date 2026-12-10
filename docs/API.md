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

Aplikasi mobile wajib memakai warna tim yang sama dengan `web/src/theme/tokens.js`:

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

## Endpoint berikutnya

- Kuis dan soal: Anggota 2.
- Kelas, siswa, dan laporan: Anggota 3.

## Riwayat perubahan

- 10 Des 2026: fondasi API, login guru, pairing smartboard, dan CRUD sesi dibuat.
- 10 Des 2026: endpoint `/api/mobile/*` (8 endpoint siswa) dan `/api/arena/*` (2 endpoint smartboard) ditambahkan beserta kontrak warna tim A–D.
