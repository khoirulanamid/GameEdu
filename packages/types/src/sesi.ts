export type TemplateGame = 'Speed Clash' | 'Territory Grid' | 'Coin Wager';
export type ModeGame = 'Latihan' | 'Arena';
export type StatusSesi = 'Berlangsung' | 'Terjadwal' | 'Selesai' | 'Draf';

export interface SesiGame {
  id: string;
  nama: string;
  kuisId: string;
  template: TemplateGame;
  kelas: string;
  jadwal?: string;
  status: StatusSesi;
  mode: ModeGame;
}
