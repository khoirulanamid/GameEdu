import type { Kuis, SesiGame, Soal, TipeSoal } from '@gameedu/types';
import { ID_KUIS_BAB_3, kuisContoh } from '../data/kuis';
import { Kelas, kelasContoh, Siswa, siswaContoh } from '../data/kelas';
import type { PengaturanState } from '../data/pengaturan';


const KUNCI_TAMBAHAN = 'gameedu-soal';
const KUNCI_SEMUA = 'gameedu-semua-soal';
const KUNCI_KUIS = 'gameedu-kuis';

const KUNCI_SESI = 'gameedu-sesi';
const KUNCI_KELAS = 'gameedu-kelas';
const KUNCI_SISWA = 'gameedu-siswa';
const KUNCI_PENGATURAN = 'gameedu-pengaturan';




// Soal lama (sebelum 26 Nov malam) memakai field kategori, bukan mapel,
// dan belum punya kelas/levelBloom. Normalisasi di sini supaya soal yang
// sudah tersimpan — mis. soal Al-Qur'an yang dibuat lewat form lama — tetap
// tampil dengan benar setelah tipe Soal diperbarui.
type SoalLama = Omit<Soal, 'kuisId' | 'tipeSoal'> & {
  kategori?: string;
  kuisId?: string;
  tipeSoal?: TipeSoal;
};


function normalisasi(semua: SoalLama[]): Soal[] {
  return semua.map((s) => ({
    ...s,
    mapel: s.mapel ?? s.kategori ?? '',
    kelas: s.kelas ?? 'VII',
    levelBloom: s.levelBloom ?? 'C3',
    durasiDetik: s.durasiDetik ?? 30,

    // Soal lama belum punya kuis: masukkan ke kuis Bab 3 · Bangun Datar,
    // dan anggap Pilihan ganda (satu-satunya tipe soal di Milestone 1).
    kuisId: s.kuisId ?? ID_KUIS_BAB_3,
    tipeSoal: s.tipeSoal ?? 'Pilihan ganda',
    jawabanTeks: s.jawabanTeks ?? '',

  }));
}

function bacaSoalTambahan(): SoalLama[] {
  try {
    return normalisasi(
      JSON.parse(localStorage.getItem(KUNCI_TAMBAHAN) ?? '[]') as SoalLama[],
    );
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


// Daftar kuis. Pertama kali dipanggil, kunci diisi tiga kuis contoh,
// lalu disimpan — jadi kuis contoh tidak hilang saat refresh.
export function bacaKuis(contoh: Kuis[] = kuisContoh): Kuis[] {

  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_KUIS) ?? 'null',
    ) as Kuis[] | null;
    if (Array.isArray(tersimpan)) return tersimpan;
  } catch {

    // abaikan isi rusak, lanjut ke seed di bawah
  }
  localStorage.setItem(KUNCI_KUIS, JSON.stringify(contoh));
  return [...contoh];

}

export function simpanKuis(semua: Kuis[]): void {
  localStorage.setItem(KUNCI_KUIS, JSON.stringify(semua));
}


export function bacaSesi(contoh: SesiGame[]): SesiGame[] {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_SESI) ?? 'null',
    ) as SesiGame[] | null;
    if (Array.isArray(tersimpan)) return tersimpan;
  } catch {
    // abaikan isi rusak, lanjut ke data contoh di bawah
  }
  localStorage.setItem(KUNCI_SESI, JSON.stringify(contoh));
  return contoh;
}

export function simpanSesi(semua: SesiGame[]): void {
  localStorage.setItem(KUNCI_SESI, JSON.stringify(semua));
}


export function bacaKelas(contoh: Kelas[] = kelasContoh): Kelas[] {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_KELAS) ?? 'null',
    ) as Kelas[] | null;
    if (Array.isArray(tersimpan)) return tersimpan;
  } catch {
    // abaikan isi rusak, lanjut ke data contoh di bawah
  }
  localStorage.setItem(KUNCI_KELAS, JSON.stringify(contoh));
  return [...contoh];
}

export function simpanKelas(semua: Kelas[]): void {
  localStorage.setItem(KUNCI_KELAS, JSON.stringify(semua));
}

export function bacaSiswa(contoh: Siswa[] = siswaContoh): Siswa[] {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_SISWA) ?? 'null',
    ) as Siswa[] | null;
    if (Array.isArray(tersimpan)) return tersimpan;
  } catch {
    // abaikan isi rusak, lanjut ke data contoh di bawah
  }
  localStorage.setItem(KUNCI_SISWA, JSON.stringify(contoh));
  return [...contoh];
}

export function simpanSiswa(semua: Siswa[]): void {
  localStorage.setItem(KUNCI_SISWA, JSON.stringify(semua));
}


export function bacaPengaturan(contoh: PengaturanState): PengaturanState {
  try {
    const tersimpan = JSON.parse(
      localStorage.getItem(KUNCI_PENGATURAN) ?? 'null',
    ) as Partial<PengaturanState> | null;
    if (tersimpan && typeof tersimpan === 'object') {
      return {
        profil: { ...contoh.profil, ...tersimpan.profil },
        smartboard: Array.isArray(tersimpan.smartboard)
          ? tersimpan.smartboard
          : contoh.smartboard,
        preferensi: { ...contoh.preferensi, ...tersimpan.preferensi },
        keamanan: { ...contoh.keamanan, ...tersimpan.keamanan },
        privasi: { ...contoh.privasi, ...tersimpan.privasi },
      };
    }
  } catch {
    // abaikan isi rusak, lanjut ke default
  }
  localStorage.setItem(KUNCI_PENGATURAN, JSON.stringify(contoh));
  return contoh;
}

export function simpanPengaturan(data: PengaturanState): void {
  localStorage.setItem(KUNCI_PENGATURAN, JSON.stringify(data));

}

