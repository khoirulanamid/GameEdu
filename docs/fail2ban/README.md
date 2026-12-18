# Fail2Ban untuk login GameEdu

Backend mencatat tiap login gagal admin/guru (termasuk login guru di
smartboard) satu baris per kejadian ke berkas log:

    2026-12-19T00:00:00.000Z LOGIN_GAGAL ip=203.0.113.7 email=guru@sekolah.sch.id status=gagal alasan=kredensial-salah

Isi baris: waktu, IP, email yang dicoba, status gagal, alasan. Kata sandi
tidak pernah dicatat. Lokasi berkas diatur env `LOG_LOGIN_PATH`, bawaan
`logs/login-gagal.log` di folder backend.

IP yang dicatat adalah `req.ip` Express dengan `trust proxy` satu lapis.
Di STB, nginx meneruskan satu nilai X-Forwarded-For saja: IP asli dari
Tailscale Funnel bila ada, atau IP LAN bila akses langsung. Meneruskan
daftar berantai membuat Express membaca 127.0.0.1, terbukti saat uji
19 Des 2026, jadi jangan pakai `$proxy_add_x_forwarded_for` di sini.
Backend mendengar di 127.0.0.1 saja (env `HOST` untuk mengubah), supaya
header itu tidak bisa dipalsukan langsung ke backend.

## Pasang di server

1. Salin `gameedu-login.conf` ke `/etc/fail2ban/filter.d/`.
2. Salin `jail-gameedu.local` ke `/etc/fail2ban/jail.d/`, sesuaikan
   `logpath` dengan `LOG_LOGIN_PATH` backend.
3. Muat ulang: `fail2ban-client reload` lalu cek
   `fail2ban-client status gameedu-login`.

## Uji

Uji brute force hanya di salinan GameEdu untuk pengujian, jangan di
sistem yang dipakai presentasi. Periksa dulu IP yang tercatat di log
adalah IP penguji yang sebenarnya, bukan IP proxy, sebelum menyimpulkan
blokirnya bekerja.
