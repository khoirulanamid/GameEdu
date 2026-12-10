# Dokumentasi REST API DOLAN

Dokumentasi resmi endpoint REST API **DOLAN (Digital Olah Logika Ajar Nusantara)**.

## Ketentuan Umum

- **Base URL**: `/api` (contoh lokal: `http://localhost:3000/api`)
- **Format respons selalu sama**:
  - Berhasil: `{ "data": <object|array>, "pesan": "..." }`
  - Gagal: `{ "data": null, "pesan": "..." }`
- **Autentikasi guru**: sertakan header `Authorization: Bearer <token_guru>` pada seluruh endpoint guru.
- **Autentikasi siswa (mobile)**: sertakan header `Authorization: Bearer <token_siswa>` pada endpoint `/api/mobile/...`.
- **Warna tim A–D**:
  - `A`: Komering (`bg: #A5B4FC`, `fg: #1E1B4B`)
  - `B`: Ogan (`bg: #FDBA74`, `fg: #431407`)
  - `C`: Lematang (`bg: #5EEAD4`, `fg: #042F2E`)
  - `D`: Musi (`bg: #F9A8D4`, `fg: #500724`)

---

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

Mendukung query opsional `?kuisId=<id>` untuk menyaring jawaban berdasarkan satu kuis tertentu.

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
