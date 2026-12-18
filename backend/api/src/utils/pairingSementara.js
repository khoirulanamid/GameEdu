import { randomInt } from 'node:crypto';

const daftar = new Map();
const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function buatKode() {
  const bagian = () => Array.from({ length: 3 }, () => huruf[randomInt(huruf.length)]).join('');
  return `${bagian()}-${bagian()}`;
}

function bersihkan() {
  const sekarang = Date.now();
  for (const [kode, item] of daftar) {
    if (item.kedaluwarsa < sekarang && !item.token) daftar.delete(kode);
    if (item.token && item.kedaluwarsa + 5 * 60 * 1000 < sekarang) daftar.delete(kode);
  }
}

export function buatPairingSementara() {
  bersihkan();
  let kode = buatKode();
  while (daftar.has(kode)) kode = buatKode();
  const item = { kode, kedaluwarsa: Date.now() + 60 * 1000, token: null, smartboard: null };
  daftar.set(kode, item);
  return item;
}

export function ambilPairingSementara(kode) {
  bersihkan();
  return daftar.get(String(kode || '').toUpperCase()) || null;
}

export function selesaikanPairingSementara(kode, token, smartboard) {
  const item = ambilPairingSementara(kode);
  if (!item || item.kedaluwarsa < Date.now()) return false;
  item.token = token;
  item.smartboard = smartboard;
  return true;
}
