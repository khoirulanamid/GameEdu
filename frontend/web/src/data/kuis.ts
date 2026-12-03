import type { Soal } from '@gameedu/types';

// Tipe lokal sementara selama packages/types belum diperbarui oleh Anggota 1.
// Saat penggabungan ke main, tipe resmi diambil dari @gameedu/types.
export type StatusKuis = 'Siap' | 'Draf';

export interface Kuis {
  id: string;
  nama: string;
  mapel: string;
  kelas: string;
  deskripsi?: string;
  status: StatusKuis;
}

export type TipeSoal = 'Pilihan ganda' | 'Benar-salah' | 'Isian singkat';

export type SoalDenganKuis = Soal & {
  kuisId?: string;
  tipeSoal?: TipeSoal;
  jawabanTeks?: string;
};

export const kuisContoh: Kuis[] = [
  {
    id: 'kuis-1',
    nama: 'Bab 3 · Bangun Datar',
    mapel: 'Matematika',
    kelas: 'VII',
    deskripsi: 'Kumpulan soal bangun datar meliputi persegi, persegi panjang, segitiga, trapesium, belah ketupat, dan lingkaran.',
    status: 'Siap',
  },
  {
    id: 'kuis-2',
    nama: 'Bab 1 · Bilangan Bulat',
    mapel: 'Matematika',
    kelas: 'VII',
    deskripsi: 'Operasi hitung bilangan bulat positif dan negatif.',
    status: 'Draf',
  },
  {
    id: 'kuis-3',
    nama: 'Bab 2 · Sistem Gerak Manusia',
    mapel: 'Biologi',
    kelas: 'VIII',
    deskripsi: 'Rangka, sendi, dan otot pada manusia.',
    status: 'Draf',
  },
];
