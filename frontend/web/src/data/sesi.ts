import type { Kuis, SesiGame, Soal } from '@gameedu/types';

export type {
  Kuis,
  StatusKuis,
  SesiGame,
  TemplateGame,
  ModeGame,
  StatusSesi,
} from '@gameedu/types';

export const DAFTAR_KELAS_SESI = ['VII-A', 'VII-B', 'VIII-A', 'VIII-B'] as const;

export const sesiContoh: SesiGame[] = [
  {
    id: 'sesi-1',
    nama: 'Pemanasan Bab 3',
    kuisId: 'kuis-bab-3-bangun-datar',
    template: 'Speed Clash',
    kelas: 'VII-A',
    jadwal: 'Hari ini, 07.30',
    status: 'Berlangsung',
    mode: 'Latihan',
  },
  {
    id: 'sesi-2',
    nama: 'Turnamen fungsi',
    kuisId: 'kuis-bab-1-bilangan-bulat',
    template: 'Territory Grid',
    kelas: 'VII-B',
    jadwal: 'Kamis 4 Des, 09.00',
    status: 'Terjadwal',
    mode: 'Arena',
  },
  {
    id: 'sesi-3',
    nama: 'Remedial Bab 3',
    kuisId: 'kuis-bab-3-bangun-datar',
    template: 'Speed Clash',
    kelas: 'VII-A',
    jadwal: 'Jumat 5 Des, 10.15',
    status: 'Terjadwal',
    mode: 'Latihan',
  },
  {
    id: 'sesi-4',
    nama: 'Kuis gerak manusia',
    kuisId: 'kuis-bab-2-sistem-gerak-manusia',
    template: 'Speed Clash',
    kelas: 'VII-B',
    jadwal: 'Senin 1 Des, 08.00',
    status: 'Selesai',
    mode: 'Latihan',
  },
  {
    id: 'sesi-5',
    nama: 'Rebut petak eksponen',
    kuisId: 'kuis-bab-1-bilangan-bulat',
    template: 'Territory Grid',
    kelas: 'VII-A',
    jadwal: 'Belum dijadwalkan',
    status: 'Draf',
    mode: 'Arena',
  },
];

type SoalDenganKuis = Soal & { kuisId?: string };

export function hitungSoalKuis(kuis: Kuis, daftarSoal: Soal[]): number {
  const soalBertipe = daftarSoal as SoalDenganKuis[];
  return soalBertipe.filter((s) => {
    if (s.kuisId) return s.kuisId === kuis.id;
    const babCocok =
      Boolean(s.bab) &&
      kuis.nama.toLowerCase().includes(s.bab!.toLowerCase());
    return babCocok && s.mapel === kuis.mapel && s.kelas === kuis.kelas;
  }).length;
}
