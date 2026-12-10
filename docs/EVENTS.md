# Event Realtime DOLAN

Handler realtime berasal dari starter kit dosen. Dokumen ini mencatat nama event yang dipakai smartboard dan aplikasi mobile agar tidak berubah diam-diam.

| Event | Arah | Isi data |
|---|---|---|
| `room:join` | HP ke server | `{ kodeRoom, token }` |
| `room:player-joined` | Server ke smartboard | `{ nama, tim }` |
| `game:start` | Smartboard ke server | `{ sesiId }` |
| `question:show` | Server ke semua | `{ nomor, teks, opsi, durasiDetik }` tanpa kunci |
| `answer:submit` | HP ke server | `{ soalId, opsi, waktuMs }` |
| `answer:count` | Server ke smartboard | `{ sudah, total }` |
| `answer:reveal` | Smartboard ke server | `{ soalId }` |
| `answer:result` | Server ke HP | `{ benar, poin, kunci, pembahasan }` |
| `leaderboard:update` | Server ke semua | `[{ nama, poin }]` |
| `sawah:pick` | HP kapten ke server | `{ baris, kolom }` |
| `sawah:update` | Server ke semua | `{ petak, timGiliran }` |
| `question:next` | Smartboard ke server | `{}` |
| `game:end` | Server ke semua | `{ juara, skorAkhir }` |

Aturan wajib:

1. Kunci jawaban tidak dikirim sebelum `answer:reveal`.
2. Poin dihitung server. Aplikasi siswa hanya mengirim pilihan dan waktu.
