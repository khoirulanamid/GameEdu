export type StatusKuis = 'Siap' | 'Draf';

export interface Kuis {
  id: string;
  nama: string;
  mapel: string;
  kelas: string;
  deskripsi?: string;
  status: StatusKuis;
}
