# Dokumentasi REST API DOLAN

Dokumen ini berisi kontrak API resmi untuk platform **DOLAN (Digital Olah Logika Ajar Nusantara)**.

- **Base URL lokal:** `http://localhost:3000`
- **Format respons baku:**
  - Berhasil: `{ "data": <object|array>, "pesan": "<keterangan>" }`
  - Gagal: `{ "data": null, "pesan": "<alasan error>" }`
- **Header otorisasi guru:**
  ```http
  Authorization: Bearer <token_jwt_guru>
  Content-Type: application/json
  ```

---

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
