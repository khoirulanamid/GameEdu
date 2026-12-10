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

## Endpoint berikutnya

- Kuis dan soal: Anggota 2.
- Kelas, siswa, dan laporan: Anggota 3.
- Mobile: Anggota 4.

## Riwayat perubahan

- 10 Des 2026: fondasi API, login guru, pairing smartboard, dan CRUD sesi dibuat.
