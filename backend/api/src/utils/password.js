import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const PANJANG_HASH = 64;

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, PANJANG_HASH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function cocokPassword(password, passwordHash) {
  const [algoritma, salt, hashTersimpan] = String(passwordHash || '').split('$');
  if (algoritma !== 'scrypt' || !salt || !hashTersimpan) return false;

  const hashMasuk = scryptSync(password, salt, PANJANG_HASH);
  const hashBenar = Buffer.from(hashTersimpan, 'hex');
  return hashBenar.length === hashMasuk.length && timingSafeEqual(hashBenar, hashMasuk);
}
