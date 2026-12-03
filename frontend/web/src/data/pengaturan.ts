export interface ProfilGuru {
  nama: string;
  email: string;
  mapel: string;
  sekolah: string;
}

export interface SmartboardItem {
  id: string;
  nama: string;
  keterangan: string;
  aktif: boolean;
}

export interface PreferensiGame {
  durasiDefaultDetik: number;
  modeDefault: 'Latihan' | 'Arena';
  tampilkanPembahasan: boolean;
  efekSuara: boolean;
  acakOpsi: boolean;
}

export interface KeamananNotifikasi {
  keluarOtomatisMenit: number;
  pengingatSesi: boolean;
  ringkasanMingguan: boolean;
}

export interface DataPrivasi {
  hapusDataAkhirTahun: boolean;
}

export interface PengaturanState {
  profil: ProfilGuru;
  smartboard: SmartboardItem[];
  preferensi: PreferensiGame;
  keamanan: KeamananNotifikasi;
  privasi: DataPrivasi;
}

export const DAFTAR_MAPEL_UTAMA = [
  'Matematika',
  'IPA · Biologi',
  'IPA · Fisika',
  'Bahasa Indonesia',
  'Bahasa Inggris',
  'IPS',
  'Informatika',
];

export const pengaturanDefault: PengaturanState = {
  profil: {
    nama: 'Rahmawati Zahra',
    email: 'guru@sekolah.sch.id',
    mapel: 'Matematika',
    sekolah: 'SMPN 1 Nusantara',
  },
  smartboard: [
    {
      id: 'sb-1',
      nama: 'Smartboard ruang VII-A',
      keterangan: 'Aktif sekarang · terhubung 07.15',
      aktif: true,
    },
    {
      id: 'sb-2',
      nama: 'Smartboard laboratorium',
      keterangan: 'Terakhir dipakai Jumat 28 Nov',
      aktif: false,
    },
  ],
  preferensi: {
    durasiDefaultDetik: 30,
    modeDefault: 'Latihan',
    tampilkanPembahasan: true,
    efekSuara: true,
    acakOpsi: true,
  },
  keamanan: {
    keluarOtomatisMenit: 30,
    pengingatSesi: true,
    ringkasanMingguan: false,
  },
  privasi: {
    hapusDataAkhirTahun: true,
  },
};
