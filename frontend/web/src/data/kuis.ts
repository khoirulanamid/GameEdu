import type { Kuis } from '@gameedu/types';

export type { Kuis, StatusKuis } from '@gameedu/types';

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
    status: 'Siap',
  },
  {
    id: ID_KUIS_BAB_1,
    nama: 'Bab 1 · Bilangan Bulat',
    mapel: 'Matematika',
    kelas: 'VII',
    status: 'Draf',
  },
  {
    id: ID_KUIS_BAB_2,
    nama: 'Bab 2 · Sistem Gerak Manusia',
    mapel: 'Biologi',
    kelas: 'VIII',
    status: 'Draf',
  },
];
