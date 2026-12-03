import type { Kuis, Soal } from '@gameedu/types';

export type { Kuis, StatusKuis } from '@gameedu/types';

// Alias kompatibilitas untuk komponen Bank Soal (Daryanto): di main, Soal
// sudah membawa kuisId/tipeSoal/jawabanTeks, jadi tipenya sama dengan Soal.
export type SoalDenganKuis = Soal;

// ID kuis contoh dipakai juga oleh migrasi soal lama (storage.ts) dan
// data contoh sesi (Sesi Game, Anggota 4), jadi didefinisikan sekali di sini.
export const ID_KUIS_BAB_3 = 'kuis-bab-3-bangun-datar';
export const ID_KUIS_BAB_1 = 'kuis-bab-1-bilangan-bulat';
export const ID_KUIS_BAB_2 = 'kuis-bab-2-sistem-gerak-manusia';

export const kuisContoh: Kuis[] = [
  {
    id: ID_KUIS_BAB_3,
    nama: 'Bab 3 · Bangun Datar',
    mapel: 'Matematika',
    kelas: 'VII',
    deskripsi: 'Kumpulan soal bangun datar meliputi persegi, persegi panjang, segitiga, trapesium, belah ketupat, dan lingkaran.',
    status: 'Siap',
  },
  {
    id: ID_KUIS_BAB_1,
    nama: 'Bab 1 · Bilangan Bulat',
    mapel: 'Matematika',
    kelas: 'VII',
    deskripsi: 'Operasi hitung bilangan bulat positif dan negatif.',
    status: 'Draf',
  },
  {
    id: ID_KUIS_BAB_2,
    nama: 'Bab 2 · Sistem Gerak Manusia',
    mapel: 'Biologi',
    kelas: 'VIII',
    deskripsi: 'Rangka, sendi, dan otot pada manusia.',
    status: 'Draf',
  },
];
