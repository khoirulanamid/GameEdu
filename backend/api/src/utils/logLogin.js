import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';

// Mencatat login gagal satu baris per kejadian, format tetap supaya mudah
// dibaca filter Fail2Ban: waktu ISO, IP, email yang dicoba, status gagal.
// Kata sandi tidak pernah dicatat.
export function barisLogLoginGagal({ waktu = new Date(), ip, email, alasan }) {
  const ipBersih = String(ip || '-').replace(/[\s]/g, '');
  const emailBersih = String(email || '-').replace(/[\s]/g, '').slice(0, 120) || '-';
  const alasanBersih = String(alasan || 'gagal').replace(/[\s]/g, '-');
  return `${waktu.toISOString()} LOGIN_GAGAL ip=${ipBersih} email=${emailBersih} status=gagal alasan=${alasanBersih}\n`;
}

export async function catatLoginGagal(req, email, alasan) {
  try {
    const berkas = process.env.LOG_LOGIN_PATH || path.join(process.cwd(), 'logs', 'login-gagal.log');
    await mkdir(path.dirname(berkas), { recursive: true });
    await appendFile(berkas, barisLogLoginGagal({ ip: req.ip, email, alasan }));
  } catch {
    // Kegagalan menulis log tidak boleh mengubah jawaban login.
  }
}
