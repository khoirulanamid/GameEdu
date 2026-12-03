import type { Soal } from '@gameedu/types';

const KUNCI_TAMBAHAN = 'gameedu-soal';
const KUNCI_SEMUA = 'gameedu-semua-soal';
const KUNCI_KUIS = 'gameedu-kuis';

// Salinan lokal spesifikasi Kuis (dibuat Anggota 1 di packages/types/src/kuis.ts).
// Saat penggabungan dengan PR Anggota 1, tipe dan bacaKuis dapat diarahkan ke sana.
export type StatusKuis = 'Siap' | 'Draf';
export interface Kuis {
  id: string;
  nama: string;
  mapel: string;
  kelas: string;
  deskripsi?: string;
  status: StatusKuis;
}

const KUIS_CONTOH: Kuis[] = [
  {
    id: 'kuis-1',
    nama: 'Bab 3 · Bangun Datar',
    mapel: 'Matematika',
    kelas: 'VII',
    status: 'Siap',
  },
  {
    id: 'kuis-2',
    nama: 'Bab 1 · Bilangan Bulat',
    mapel: 'Matematika',
    kelas: 'VII',
    status: 'Draf',
  },
  {
    id: 'kuis-3',
    nama: 'Bab 2 · Sistem Gerak Manusia',
    mapel: 'Biologi',
    kelas: 'VIII',
    status: 'Draf',
  },
];

export function bacaKuis(): Kuis[] {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_KUIS) ?? 'null',
    ) as Kuis[] | null;
    if (Array.isArray(tersimpan) && tersimpan.length > 0) {
      return tersimpan;
    }
  } catch {
    // abaikan isi rusak, lanjut ke data contoh di bawah
  }
  localStorage.setItem(KUNCI_KUIS, JSON.stringify(KUIS_CONTOH));
  return KUIS_CONTOH;
}

// Soal lama (sebelum 26 Nov malam) memakai field `kategori`, bukan `mapel`,
// dan belum punya kelas/levelBloom. Soal Milestone 1 belum punya `tipeSoal`
// dan `kuisId`. Normalisasi di sini supaya soal yang sudah tersimpan tetap
// tampil dan berjalan dengan benar setelah tipe Soal diperbarui.
type SoalLama = Omit<Soal, 'tipeSoal' | 'kuisId' | 'jawabanTeks'> &
  Partial<Pick<Soal, 'tipeSoal' | 'kuisId' | 'jawabanTeks'>> & {
    kategori?: string;
  };

function normalisasi(semua: SoalLama[]): Soal[] {
  const daftarKuis = bacaKuis();
  const idKuisDefault =
    daftarKuis.find((k) => k.nama === 'Bab 3 · Bangun Datar')?.id ??
    daftarKuis[0]?.id ??
    'kuis-1';

  return semua.map((s) => ({
    ...s,
    mapel: s.mapel ?? s.kategori ?? '',
    kelas: s.kelas ?? 'VII',
    levelBloom: s.levelBloom ?? 'C3',
    durasiDetik: s.durasiDetik ?? 30,
    tipeSoal: s.tipeSoal ?? 'Pilihan ganda',
    kuisId: s.kuisId || idKuisDefault,
    jawabanTeks: s.jawabanTeks ?? '',
  }));
}

function bacaSoalTambahan(): SoalLama[] {
  try {
    return JSON.parse(
      localStorage.getItem(KUNCI_TAMBAHAN) ?? '[]',
    ) as SoalLama[];
  } catch {
    return [];
  }
}

// Daftar penuh: soal contoh + soal tambahan + hasil edit. Pertama kali
// dipanggil, daftar dimigrasi dari soal contoh + kunci lama, lalu disimpan
// ke kunci baru — jadi edit dan hapus soal contoh pun tersimpan dan tidak
// hilang saat refresh.
export function bacaSemuaSoal(contoh: Soal[]): Soal[] {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_SEMUA) ?? 'null',
    ) as SoalLama[] | null;
    if (tersimpan) return normalisasi(tersimpan);
  } catch {
    // abaikan isi rusak, lanjut ke migrasi di bawah
  }
  const gabungan = normalisasi([...contoh, ...bacaSoalTambahan()]);
  localStorage.setItem(KUNCI_SEMUA, JSON.stringify(gabungan));
  return gabungan;
}

export function simpanSemuaSoal(semua: Soal[]): void {
  localStorage.setItem(KUNCI_SEMUA, JSON.stringify(semua));
}
