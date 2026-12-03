export type TimDefault = 'Ogan' | 'Lematang' | 'Musi' | 'Komering';
export type StatusAkunSiswa = 'Aktif' | 'Belum login';

export const DAFTAR_TIM: TimDefault[] = [
  'Ogan',
  'Lematang',
  'Musi',
  'Komering',
];

export const DAFTAR_TAHUN_AJARAN = [
  '2026/2027 · Ganjil',
  '2026/2027 · Genap',
  '2025/2026 · Ganjil',
  '2025/2026 · Genap',
];

export interface Kelas {
  id: string;
  nama: string;
  mapel: string;
  tahunAjaran: string;
  kode: string;
}

export interface Siswa {
  id: string;
  kelasId: string;
  nama: string;
  nis: string;
  timDefault: TimDefault;
  akun: StatusAkunSiswa;
}

export const kelasContoh: Kelas[] = [
  {
    id: 'kelas-1',
    nama: 'XI IPA 2',
    mapel: 'Matematika',
    tahunAjaran: '2026/2027 · Ganjil',
    kode: 'KLS-7Q2',
  },
  {
    id: 'kelas-2',
    nama: 'X IPA 1',
    mapel: 'Matematika',
    tahunAjaran: '2026/2027 · Ganjil',
    kode: 'KLS-4M8',
  },
  {
    id: 'kelas-3',
    nama: 'XI IPA 1',
    mapel: 'Matematika',
    tahunAjaran: '2026/2027 · Ganjil',
    kode: 'KLS-9T5',
  },
];

export const siswaContoh: Siswa[] = [
  {
    id: 'siswa-1',
    kelasId: 'kelas-1',
    nama: 'Rara Anggraini',
    nis: '20261040',
    timDefault: 'Ogan',
    akun: 'Aktif',
  },
  {
    id: 'siswa-2',
    kelasId: 'kelas-1',
    nama: 'Dimas Saputra',
    nis: '20261041',
    timDefault: 'Lematang',
    akun: 'Aktif',
  },
  {
    id: 'siswa-3',
    kelasId: 'kelas-1',
    nama: 'Salsabila Putri',
    nis: '20261042',
    timDefault: 'Musi',
    akun: 'Aktif',
  },
  {
    id: 'siswa-4',
    kelasId: 'kelas-1',
    nama: 'Fajar Ramadhan',
    nis: '20261043',
    timDefault: 'Komering',
    akun: 'Belum login',
  },
  {
    id: 'siswa-5',
    kelasId: 'kelas-1',
    nama: 'Nadia Kusuma',
    nis: '20261044',
    timDefault: 'Ogan',
    akun: 'Aktif',
  },
  {
    id: 'siswa-6',
    kelasId: 'kelas-1',
    nama: 'Bagas Pratama',
    nis: '20261045',
    timDefault: 'Lematang',
    akun: 'Aktif',
  },
  {
    id: 'siswa-7',
    kelasId: 'kelas-1',
    nama: 'Intan Permata',
    nis: '20261046',
    timDefault: 'Musi',
    akun: 'Aktif',
  },
  {
    id: 'siswa-8',
    kelasId: 'kelas-1',
    nama: 'Rizky Maulana',
    nis: '20261047',
    timDefault: 'Komering',
    akun: 'Aktif',
  },
  {
    id: 'siswa-9',
    kelasId: 'kelas-2',
    nama: 'Aulia Azzahra',
    nis: '20261048',
    timDefault: 'Ogan',
    akun: 'Aktif',
  },
  {
    id: 'siswa-10',
    kelasId: 'kelas-2',
    nama: 'Reza Alfarizi',
    nis: '20261049',
    timDefault: 'Lematang',
    akun: 'Aktif',
  },
  {
    id: 'siswa-11',
    kelasId: 'kelas-2',
    nama: 'Putri Maharani',
    nis: '20261050',
    timDefault: 'Musi',
    akun: 'Belum login',
  },
  {
    id: 'siswa-12',
    kelasId: 'kelas-2',
    nama: 'Ilham Nugroho',
    nis: '20261051',
    timDefault: 'Komering',
    akun: 'Aktif',
  },
  {
    id: 'siswa-13',
    kelasId: 'kelas-3',
    nama: 'Nabila Safitri',
    nis: '20261052',
    timDefault: 'Ogan',
    akun: 'Aktif',
  },
  {
    id: 'siswa-14',
    kelasId: 'kelas-3',
    nama: 'Galih Prasetyo',
    nis: '20261053',
    timDefault: 'Lematang',
    akun: 'Aktif',
  },
  {
    id: 'siswa-15',
    kelasId: 'kelas-3',
    nama: 'Tiara Puspita',
    nis: '20261054',
    timDefault: 'Musi',
    akun: 'Aktif',
  },
  {
    id: 'siswa-16',
    kelasId: 'kelas-3',
    nama: 'Yoga Pratama',
    nis: '20261055',
    timDefault: 'Komering',
    akun: 'Belum login',
  },
];

export function buatKodeKelas(): string {
  const karakter = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let kode = '';
  for (let i = 0; i < 3; i += 1) {
    kode += karakter[Math.floor(Math.random() * karakter.length)];
  }
  return `KLS-${kode}`;
}
