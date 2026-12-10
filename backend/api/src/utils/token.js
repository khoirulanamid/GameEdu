import { createHmac, timingSafeEqual } from 'node:crypto';
import { HttpError } from './httpError.js';

function base64Url(value) {
  return Buffer.from(value).toString('base64url');
}

function secret() {
  if (!process.env.JWT_SECRET) {
    throw new HttpError(500, 'JWT_SECRET belum dikonfigurasi di backend/api/.env');
  }
  return process.env.JWT_SECRET;
}

function signature(data) {
  return createHmac('sha256', secret()).update(data).digest('base64url');
}

export function buatToken(payload, masaBerlakuDetik = 8 * 60 * 60) {
  const sekarang = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const isi = base64Url(
    JSON.stringify({ ...payload, iat: sekarang, exp: sekarang + masaBerlakuDetik }),
  );
  const data = `${header}.${isi}`;
  return `${data}.${signature(data)}`;
}

export function verifikasiToken(token) {
  const bagian = String(token || '').split('.');
  if (bagian.length !== 3) throw new HttpError(401, 'Token tidak valid');

  const data = `${bagian[0]}.${bagian[1]}`;
  const tandaTanganBenar = Buffer.from(signature(data));
  const tandaTanganMasuk = Buffer.from(bagian[2]);
  if (
    tandaTanganBenar.length !== tandaTanganMasuk.length ||
    !timingSafeEqual(tandaTanganBenar, tandaTanganMasuk)
  ) {
    throw new HttpError(401, 'Token tidak valid');
  }

  let payload;
  try {
    payload = JSON.parse(Buffer.from(bagian[1], 'base64url').toString('utf8'));
  } catch {
    throw new HttpError(401, 'Token tidak valid');
  }

  if (!payload.exp || payload.exp <= Math.floor(Date.now() / 1000)) {
    throw new HttpError(401, 'Token sudah kedaluwarsa, silakan masuk lagi');
  }
  return payload;
}
