import type { Kuis, LevelBloom, Soal } from '@gameedu/types';

export interface SiswaPerhatian {
  id: string;
  inisial: string;
  nama: string;
  alasan: string;
  skor: number | null;
}

export interface DataKelasLaporan {
  kelas: string;
  totalSiswa: number;
  sesiPerMinggu: number;
  sesiDimainkan: number;
  rataRataSkor: number;
  selisihSkor: string;
  partisipasiPersen: number;
  siswaAktif: number;
  akurasiBloom: Record<'C1' | 'C2' | 'C3' | 'C4' | 'C5', number>;
  siswaPerhatian: SiswaPerhatian[];
}

export interface SoalSulitItem {
  id: string;
  soalId?: string;
  pertanyaan: string;
  bloom: LevelBloom;
  persenBenar: number;
  pengecohTerbanyak: string;
}

export const DAFTAR_KELAS_LAPORAN = ['VII-A', 'VII-B', 'VIII-A', 'VIII-B'] as const;
export const DAFTAR_PERIODE_LAPORAN = [
  'Desember 2026',
  'November 2026',
  'Oktober 2026',
] as const;

const DATA_DASAR_KELAS: Record<string, DataKelasLaporan> = {
  'VII-A': {
    kelas: 'VII-A',
    totalSiswa: 32,
    sesiPerMinggu: 4,
    sesiDimainkan: 12,
    rataRataSkor: 71,
    selisihSkor: '+6 dari bulan lalu',
    partisipasiPersen: 94,
    siswaAktif: 30,
    akurasiBloom: { C1: 88, C2: 79, C3: 64, C4: 48, C5: 35 },
    siswaPerhatian: [
      {
        id: 's-1',
        inisial: 'BP',
        nama: 'Bagas Pratama',
        alasan: 'Akurasi C3 rendah, sering menjawab di 2 detik pertama',
        skor: 48,
      },
      {
        id: 's-2',
        inisial: 'IP',
        nama: 'Intan Permata',
        alasan: 'Tidak ikut 3 sesi terakhir',
        skor: null,
      },
      {
        id: 's-3',
        inisial: 'FR',
        nama: 'Fajar Ramadhan',
        alasan: 'Skor turun 15 poin dalam 2 minggu',
        skor: 55,
      },
      {
        id: 's-4',
        inisial: 'RM',
        nama: 'Rizky Maulana',
        alasan: 'Benar di C1–C2, hampir selalu salah di C4',
        skor: 58,
      },
    ],
  },
  'VII-B': {
    kelas: 'VII-B',
    totalSiswa: 32,
    sesiPerMinggu: 3,
    sesiDimainkan: 10,
    rataRataSkor: 68,
    selisihSkor: '+4 dari bulan lalu',
    partisipasiPersen: 91,
    siswaAktif: 29,
    akurasiBloom: { C1: 84, C2: 75, C3: 61, C4: 44, C5: 32 },
    siswaPerhatian: [
      {
        id: 's-5',
        inisial: 'AN',
        nama: 'Aulia Nisa',
        alasan: 'Sering kehabisan waktu di soal hitungan C3–C4',
        skor: 51,
      },
      {
        id: 's-6',
        inisial: 'DK',
        nama: 'Dimas Kurniawan',
        alasan: 'Tidak ikut 2 sesi Speed Clash terakhir',
        skor: null,
      },
      {
        id: 's-7',
        inisial: 'SA',
        nama: 'Siti Aminah',
        alasan: 'Tertukar rumus keliling dan luas bangun datar',
        skor: 56,
      },
    ],
  },
  'VIII-A': {
    kelas: 'VIII-A',
    totalSiswa: 32,
    sesiPerMinggu: 3,
    sesiDimainkan: 9,
    rataRataSkor: 76,
    selisihSkor: '+8 dari bulan lalu',
    partisipasiPersen: 97,
    siswaAktif: 31,
    akurasiBloom: { C1: 92, C2: 85, C3: 74, C4: 62, C5: 54 },
    siswaPerhatian: [
      {
        id: 's-8',
        inisial: 'RA',
        nama: 'Reza Alamsyah',
        alasan: 'Perlu penguatan pada soal analisis C4–C5',
        skor: 59,
      },
      {
        id: 's-9',
        inisial: 'NP',
        nama: 'Nadia Putri',
        alasan: 'Skor turun 10 poin pada kuis pengayaan',
        skor: 61,
      },
    ],
  },
  'VIII-B': {
    kelas: 'VIII-B',
    totalSiswa: 32,
    sesiPerMinggu: 2,
    sesiDimainkan: 8,
    rataRataSkor: 66,
    selisihSkor: '+3 dari bulan lalu',
    partisipasiPersen: 88,
    siswaAktif: 28,
    akurasiBloom: { C1: 81, C2: 72, C3: 58, C4: 41, C5: 30 },
    siswaPerhatian: [
      {
        id: 's-10',
        inisial: 'MF',
        nama: 'M. Farhan',
        alasan: 'Akurasi C3–C4 di bawah 45% pada Territory Grid',
        skor: 46,
      },
      {
        id: 's-11',
        inisial: 'TW',
        nama: 'Tiara Wulandari',
        alasan: 'Tidak ikut 2 sesi terakhir',
        skor: null,
      },
      {
        id: 's-12',
        inisial: 'HS',
        nama: 'Hendra Saputra',
        alasan: 'Kesulitan memahami soal cerita trapesium',
        skor: 53,
      },
    ],
  },
};

const PENGECOH_CONTOH_BY_ID: Record<
  string,
  { persenBenar: number; pengecoh: string }
> = {
  'soal-8': {
    persenBenar: 31,
    pengecoh: '168 cm² (lupa membagi 2 pada rumus luas trapesium)',
  },
  'soal-7': {
    persenBenar: 35,
    pengecoh: '154 m (tertukar rumus keliling dan luas lingkaran)',
  },
  'soal-6': {
    persenBenar: 52,
    pengecoh: '192 cm² (lupa membagi 2 hasil kali diagonal)',
  },
  'soal-5': {
    persenBenar: 58,
    pengecoh: 'Belah ketupat (terbalik ciri sisi sejajar)',
  },
  'soal-4': {
    persenBenar: 64,
    pengecoh: '44 cm² (menghitung keliling, bukan luas)',
  },
};

function clampPersen(nilai: number): number {
  return Math.max(15, Math.min(98, Math.round(nilai)));
}

export function hitungDataLaporan(
  kelas: string,
  periode: string,
  kuisId: string,
  daftarKuis: Kuis[],
): DataKelasLaporan {
  const dasar = DATA_DASAR_KELAS[kelas] ?? DATA_DASAR_KELAS['VII-A'];

  const faktorPeriode =
    periode === 'Desember 2026' ? 3 : periode === 'Oktober 2026' ? -4 : 0;

  const indexKuis = daftarKuis.findIndex((k) => k.id === kuisId);
  const faktorKuis = kuisId === 'Semua' || indexKuis <= 0 ? 0 : -indexKuis * 3;
  const sesiFactor = kuisId === 'Semua' ? 1 : 0.45;

  const sesiDimainkan = Math.max(
    1,
    Math.round((dasar.sesiDimainkan + (periode === 'Desember 2026' ? -8 : 0)) * sesiFactor),
  );
  const rataRataSkor = clampPersen(dasar.rataRataSkor + faktorPeriode + faktorKuis);

  const akurasiBloom: Record<'C1' | 'C2' | 'C3' | 'C4' | 'C5', number> = {
    C1: clampPersen(dasar.akurasiBloom.C1 + faktorPeriode + faktorKuis),
    C2: clampPersen(dasar.akurasiBloom.C2 + faktorPeriode + faktorKuis),
    C3: clampPersen(dasar.akurasiBloom.C3 + faktorPeriode + faktorKuis),
    C4: clampPersen(dasar.akurasiBloom.C4 + faktorPeriode + faktorKuis),
    C5: clampPersen(dasar.akurasiBloom.C5 + faktorPeriode + faktorKuis),
  };

  const selisihSkor =
    periode === 'Desember 2026'
      ? '+3 dari November'
      : periode === 'Oktober 2026'
        ? '+2 dari September'
        : '+6 dari Oktober';

  return {
    ...dasar,
    sesiDimainkan,
    sesiPerMinggu: kuisId === 'Semua' ? dasar.sesiPerMinggu : Math.max(1, Math.round(dasar.sesiPerMinggu / 2)),
    rataRataSkor,
    selisihSkor,
    akurasiBloom,
  };
}

function cariPengecohDariSoal(soal: Soal): string {
  const preset = PENGECOH_CONTOH_BY_ID[soal.id];
  if (preset) return preset.pengecoh;

  if (soal.tipeSoal === 'Isian singkat') {
    return 'Jawaban kurang tepat / format satuan belum sesuai';
  }
  if (soal.tipeSoal === 'Benar-salah') {
    return soal.kunciJawaban === 'A' ? 'Salah' : 'Benar';
  }

  const opsiSalah = (['A', 'B', 'C', 'D'] as const).find(
    (h) => h !== soal.kunciJawaban && soal.pilihan[h].trim(),
  );
  return opsiSalah ? soal.pilihan[opsiSalah] : 'Pilihan pengecoh belum tercatat';
}

function estimasiPersenBenar(soal: Soal, offsetKelas: number): number {
  const preset = PENGECOH_CONTOH_BY_ID[soal.id];
  if (preset) return clampPersen(preset.persenBenar + offsetKelas);

  const dasarBloom: Record<LevelBloom, number> = {
    C1: 86,
    C2: 76,
    C3: 60,
    C4: 42,
    C5: 34,
    C6: 29,
  };
  return clampPersen(dasarBloom[soal.levelBloom] + offsetKelas);
}

export function ambilSoalSulit(
  daftarSoal: Soal[],
  kuisId: string,
  kelas: string,
): SoalSulitItem[] {
  const soalTerfilter =
    kuisId === 'Semua'
      ? daftarSoal
      : daftarSoal.filter((s) => s.kuisId === kuisId);

  const offsetKelas =
    kelas === 'VIII-A' ? 6 : kelas === 'VIII-B' ? -4 : kelas === 'VII-B' ? -2 : 0;

  return soalTerfilter
    .map((soal) => ({
      id: soal.id,
      soalId: soal.id,
      pertanyaan: soal.pertanyaan,
      bloom: soal.levelBloom,
      persenBenar: estimasiPersenBenar(soal, offsetKelas),
      pengecohTerbanyak: cariPengecohDariSoal(soal),
    }))
    .sort((a, b) => a.persenBenar - b.persenBenar)
    .slice(0, 4);
}
