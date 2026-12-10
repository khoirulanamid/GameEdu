# Event Realtime DOLAN

Handler realtime server berasal dari starter kit dosen (`backend/api/src/realtime/`). Dokumen ini mencatat daftar event, arah, payload, dan alur permainan yang dipakai oleh Smartboard (`/arena`) dan Aplikasi Mobile Siswa agar tidak berubah diam-diam.

> **Status starter kit server:** Saat ini `backend/api/src/realtime/events.js` berisi daftar konstanta `EVENT_REALTIME`, dan `frontend/web/src/services/socket.js` serta `frontend/web/src/hooks/useArena.js` sudah terhubung ke seluruh event di bawah ini. Handler server Socket.io (`backend/api/src/realtime/index.js`) **menunggu starter kit dari dosen**.

## Daftar Event

| Event | Arah | Isi data | Keterangan |
|---|---|---|---|
| `room:join` | HP ke server | `{ kodeRoom, token }` | Siswa masuk ke room Socket.io memakai token siswa dari `POST /api/mobile/masuk` |
| `room:player-joined` | Server ke smartboard | `{ nama, tim }` | Smartboard menambah siswa ke daftar lobi dan menghitung total peserta |
| `game:start` | Smartboard ke server | `{ sesiId }` | Guru/operator memulai sesi dari layar smartboard |
| `question:show` | Server ke semua | `{ soalId, nomor, teks, opsi, durasiDetik }` | `opsi` hanya berisi `id`, `huruf`, `teks` **tanpa `is_kunci`** |
| `answer:submit` | HP ke server | `{ soalId, opsi, waktuMs }` | Aplikasi siswa mengirim pilihan dan waktu jawab |
| `answer:count` | Server ke smartboard | `{ sudah, total }` | Progres jumlah siswa yang sudah menjawab soal aktif |
| `answer:reveal` | Smartboard ke server | `{ soalId }` | Smartboard memicu pembukaan kunci jawaban setelah waktu habis / semua menjawab |
| `answer:result` | Server ke HP & smartboard | `{ benar, poin, kunci, pembahasan }` | Poin dihitung di server; `kunci` & `pembahasan` baru dikirim saat reveal |
| `leaderboard:update` | Server ke semua | `[{ nama, tim, poin }]` | Pembaruan peringkat sementara setelah jawaban dinilai |
| `sawah:pick` | HP kapten ke server | `{ baris, kolom }` | Khusus mode **Rebut Sawah**: kapten tim memilih petak pada papan 5×5 |
| `sawah:update` | Server ke semua | `{ petak, timGiliran }` | Papan 5×5 terbaru (`[{ id, baris, kolom, nilai, timPemilik }]`) dan giliran tim berikutnya (`A`/`B`/`C`/`D`) |
| `question:next` | Smartboard ke server | `{}` | Lanjut ke soal berikutnya (atau mengakhiri game jika soal habis) |
| `game:end` | Server ke semua | `{ juara, skorAkhir }` | Permainan selesai dan menampilkan pemenang |

## Alur Sesi Speed Clash

1. Guru membuat sesi via `POST /api/sesi` dan mendapatkan `kodeRoom` (6 digit).
2. Smartboard terhubung lewat `POST /api/auth/pairing`, membuka `/arena/speed/:kodeRoom`, lalu menyambung Socket.io.
3. Siswa masuk room lewat REST (`POST /api/mobile/sesi/gabung`) dan realtime (`room:join` `{ kodeRoom, token }`).
4. Server mengirim `room:player-joined` `{ nama, tim }` ke smartboard.
5. Smartboard mengirim `game:start` `{ sesiId }`.
6. Untuk tiap soal:
   - Server mengirim `question:show` `{ soalId, nomor, teks, opsi, durasiDetik }` (tanpa kunci jawaban).
   - Siswa mengirim `answer:submit` `{ soalId, opsi, waktuMs }`.
   - Server mengirim `answer:count` `{ sudah, total }` ke smartboard.
   - Smartboard mengirim `answer:reveal` `{ soalId }`.
   - Server menghitung poin, mengirim `answer:result` `{ benar, poin, kunci, pembahasan }`, dan menyiarkan `leaderboard:update`.
   - Smartboard mengirim `question:next` `{}`.
7. Setelah soal terakhir, server mengirim `game:end` `{ juara, skorAkhir }`.

## Alur Sesi Rebut Sawah (5×5)

- Sama seperti Speed Clash pada langkah masuk room, `question:show`, `answer:submit`, dan `answer:reveal`.
- Tim yang berhak memilih petak melalui kaptennya mengirim `sawah:pick` `{ baris, kolom }` (baris 1–5, kolom 1–5).
- Server memperbarui kepemilikan petak (`timPemilik`: `A`/`B`/`C`/`D`) dan menyiarkan `sawah:update` `{ petak, timGiliran }`.

## Aturan Keamanan Wajib

1. **Kunci jawaban tidak pernah dikirim sebelum `answer:reveal`.** Payload `question:show` tidak boleh mengandung `is_kunci`.
2. **Poin dihitung di server.** Aplikasi siswa dan smartboard hanya mengirim pilihan dan waktu; server yang memvalidasi dan menghitung skor.
