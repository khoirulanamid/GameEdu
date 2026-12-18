# Deploy GameEdu ke Railway

Satu project Railway berisi lima service:

| Service | Root Directory | Build Command | Start Command |
| --- | --- | --- | --- |
| MySQL | database Railway | - | - |
| api | `backend/api` | `npm install` | `node src/index.js` |
| web | `frontend/web` | `npm install && npm run build` | `npx vite preview --host 0.0.0.0 --port $PORT` |
| smartboard | `frontend/smartboard` | `npm install && npm run build` | `npx vite preview --host 0.0.0.0 --port $PORT` |
| mobile | `frontend/mobile` | `npm install && npm run build` | `npx vite preview --host 0.0.0.0 --port $PORT` |

## Urutan

1. Push branch `main` GameEdu ke GitHub.
2. Buat project Railway dari repo GitHub `khoirulanamid/GameEdu`.
3. Tambahkan database MySQL.
4. Buat service `api`, `web`, `smartboard`, dan `mobile` dari repo yang sama, lalu atur Root Directory seperti tabel di atas.
5. Generate domain publik untuk `api`, `web`, `smartboard`, dan `mobile`.
6. Isi environment variable di bawah.
7. Deploy `api`, jalankan migrasi database, lalu deploy tiga frontend.
8. Uji login guru, smartboard, QR room, mobile siswa, latihan, dan realtime.

## Environment variable api

```text
PORT=${{PORT}}
DB_HOST=${{MySQL.MYSQLHOST}}
DB_PORT=${{MySQL.MYSQLPORT}}
DB_USER=${{MySQL.MYSQLUSER}}
DB_PASS=${{MySQL.MYSQLPASSWORD}}
DB_NAME=${{MySQL.MYSQLDATABASE}}
JWT_SECRET=<buat rahasia acak panjang, jangan commit>
CORS_ORIGIN=https://<domain-web>,https://<domain-smartboard>,https://<domain-mobile>
```

Healthcheck path: `/api/health`

## Environment variable frontend

Web guru:

```text
VITE_API_URL=https://<domain-api>
VITE_SMARTBOARD_URL=https://<domain-smartboard>
```

Smartboard:

```text
VITE_API_URL=https://<domain-api>
VITE_WEB_URL=https://<domain-web>
```

Mobile siswa, perhatikan akhiran `/api`:

```text
VITE_API_URL=https://<domain-api>/api
```

Environment variable frontend dibaca saat build. Setelah mengubahnya, redeploy service frontend tersebut.

## Migrasi database

Setelah MySQL dan api terhubung, jalankan dari root repo dengan environment database Railway:

```bash
npm run db:migrate
npm run db:seed
```

Jangan menjalankan seed berulang pada database produksi yang sudah berisi data guru. Migrasi membuat tabel yang belum ada tanpa menghapus data.

## Catatan biaya

Railway Free dapat membuat service tidur saat idle, sehingga realtime dan login pertama bisa lambat atau terputus. Untuk pemakaian kelas yang selalu siap, gunakan paket berbayar dan pantau usage RAM serta CPU.
