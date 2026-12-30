import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'dolan-token-siswa';

type Siswa = { id: number; nama: string; nis: string; kelas: string; tim: string; fotoProfil?: string | null };
type Sesi = { id: number; nama: string; template: string; kodeRoom: string; status: string; judulKuis: string; mapel: string };
type Latihan = { id: number; judul: string; mapel: string; bab?: string; jumlahSoal: number; skorTerakhir: number | null; bloomAwal?: string; bloomAkhir?: string; kesulitan?: string; progresTerjawab?: number };
type SoalLatihan = { id: number; nomor: number; tipe: string; teks: string; bloom: string; kesulitan: string; durasiDetik: number; petunjuk?: string | null; opsi: { id: number; huruf: string; teks: string }[] };
type HasilJawabanLatihan = { benar: boolean; kunci?: { opsiId: number; huruf: string; teks: string } | null; pembahasan?: string };
type HasilLatihan = { nilai: number; poin?: number; durasiDetik?: number; totalSoal: number; jumlahBenar: number; jumlahSalah: number; akurasiBloom?: { bloom: string; total: number; benar: number; persenBenar: number }[]; semuaJawaban?: { nomor: number; soalId: number; benar: boolean }[]; miskonsepsi?: { nomor: number }[]; nomorSalah: { nomor: number; soalId: number; teks: string; jawabanSiswa?: string; kunci?: string; kunciOpsiId?: number; kunciTeks?: string; pembahasan?: string }[] };
type Peringkat = { peringkat: number; id: number; nama: string; totalPoin: number; adalahSaya: boolean; tim?: string; namaTim?: string };
type PeringkatTim = { peringkat: number; tim: string; namaTim: string; jumlahSiswa: number; totalPoin: number; menangSesi?: number; adalahTimSaya?: boolean };
type SoalArena = { soalId: number; nomor: number; totalSoal: number; teks: string; tipe: string; opsi: { id: number; huruf: string; teks: string }[]; durasiDetik: number; sisaDetik?: number; template?: string; timGiliran?: string | null; petakDipilih?: { baris: number; kolom: number } | null; kaptenId?: number | null };
type PetakSawah = { id: number; baris: number; kolom: number; nilai: number; timPemilik: string | null };
const NAMA_TIM: Record<string, string> = { A: 'Komering', B: 'Ogan', C: 'Lematang', D: 'Musi' };
const WARNA_TIM: Record<string, { bg: string; fg: string }> = {
  A: { bg: '#A5B4FC', fg: '#1E1B4B' }, B: { bg: '#FDBA74', fg: '#431407' },
  C: { bg: '#5EEAD4', fg: '#042F2E' }, D: { bg: '#F9A8D4', fg: '#500724' },
};
type HasilArena = { benar?: boolean; poin?: number; kunci?: string; kunciTeks?: string; pembahasan?: string; waktuDetik?: number | null; terjawab?: boolean; peringkat?: number | null; totalPoin?: number | null; jumlahSalah?: number; batasSalah?: number; tereliminasi?: boolean; sudahTebus?: boolean; biayaTebus?: number };
type Beranda = {
  siswa: Siswa;
  sesiBerlangsung: Sesi[];
  statistik: { totalLatihan: number; rataRataSkor: number; akurasiPersen: number; poinSesi: number };
};

async function api<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...init.headers },
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.pesan || 'Tidak bisa terhubung ke server');
  return body.data as T;
}

function Logo() {
  return <div className="logo" aria-hidden="true"><i className="oranye" /><i className="biru">★</i><i className="tosca" /><i className="ungu" /></div>;
}

let konteksSuara: AudioContext | null = null;
function ambilKonteksSuara() {
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) return null;
  if (!konteksSuara) konteksSuara = new Ctx();
  if (konteksSuara.state === 'suspended') konteksSuara.resume().catch(() => {});
  return konteksSuara;
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => ambilKonteksSuara(), { passive: true });
}

function bunyiHasil(benar: boolean) {
  try {
    const ctx = ambilKonteksSuara();
    if (!ctx) return;
    const nada = (frekuensi: number, mulai: number, durasi: number, tipe: OscillatorType, volume = 0.16) => {
      const osilator = ctx.createOscillator();
      const penguat = ctx.createGain();
      osilator.type = tipe;
      osilator.frequency.setValueAtTime(frekuensi, ctx.currentTime + mulai);
      penguat.gain.setValueAtTime(volume, ctx.currentTime + mulai);
      penguat.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + mulai + durasi);
      osilator.connect(penguat).connect(ctx.destination);
      osilator.start(ctx.currentTime + mulai);
      osilator.stop(ctx.currentTime + mulai + durasi);
    };
    if (benar) { nada(659, 0, 0.16, 'sine'); nada(880, 0.13, 0.28, 'sine'); }
    else { nada(220, 0, 0.22, 'square', 0.09); nada(165, 0.2, 0.34, 'square', 0.09); }
  } catch { /* suara tidak didukung */ }
}

function Splash() {
  return (
    <main className="splash">
      <span className="kotak kanan" /><span className="kotak kiri" />
      <Logo />
      <h1>GameEdu</h1>
      <p>Digital Olah Logika<br />Ajar Nusantara</p>
      <span className="slogan">Main sambil mikir</span>
      <div className="loading"><i /></div>
      <img className="unuha" src="/logo-unuha.png" alt="Logo Universitas Nurul Huda" />
      <small>Dikembangkan oleh</small>
      <strong>Pendidikan Teknologi Informasi<br />Universitas Nurul Huda</strong>
    </main>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '');
  const [beranda, setBeranda] = useState<Beranda | null>(null);
  const [latihan, setLatihan] = useState<Latihan[]>([]);
  const [peringkat, setPeringkat] = useState<Peringkat[]>([]);
  const [peringkatTim, setPeringkatTim] = useState<PeringkatTim[]>([]);
  const [modePeringkat, setModePeringkat] = useState<'siswa' | 'tim'>(() => localStorage.getItem('gameedu-peringkat-mode') === 'tim' ? 'tim' : 'siswa');
  const [periodePeringkat, setPeriodePeringkat] = useState<'minggu' | 'bulan'>(() => localStorage.getItem('gameedu-peringkat-periode') === 'bulan' ? 'bulan' : 'minggu');
  useEffect(() => { localStorage.setItem('gameedu-peringkat-mode', modePeringkat); }, [modePeringkat]);
  useEffect(() => { localStorage.setItem('gameedu-peringkat-periode', periodePeringkat); }, [periodePeringkat]);
  const [tab, setTab] = useState<'beranda' | 'latihan' | 'peringkat' | 'profil'>(() => {
    const tersimpan = localStorage.getItem('gameedu-tab-siswa');
    return tersimpan === 'latihan' || tersimpan === 'peringkat' || tersimpan === 'profil' ? tersimpan : 'beranda';
  });
  useEffect(() => { localStorage.setItem('gameedu-tab-siswa', tab); }, [tab]);
  const [error, setError] = useState('');
  const [kodeKelas, setKodeKelas] = useState(() => new URLSearchParams(window.location.search).get('kelas')?.toUpperCase() || '');
  const [modeDaftar, setModeDaftar] = useState(() => { const p = new URLSearchParams(window.location.search); return Boolean(p.get('kelas') && p.get('t')); });
  const [qrDiperiksa, setQrDiperiksa] = useState(() => { const p = new URLSearchParams(window.location.search); return !(p.get('kelas') && p.get('t')); });
  const [qrKedaluwarsa, setQrKedaluwarsa] = useState(false);
  const [namaDaftar, setNamaDaftar] = useState('');
  const [acaraPasang, setAcaraPasang] = useState<any>(null);
  const [petunjukPasang, setPetunjukPasang] = useState(false);
  const [tampilPopupPasang, setTampilPopupPasang] = useState(false);

  async function pasangAplikasi() {
    if (acaraPasang) {
      acaraPasang.prompt();
      await acaraPasang.userChoice;
      setAcaraPasang(null);
    } else {
      setPetunjukPasang(true);
    }
  }

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (!(p.get('kelas') && p.get('t'))) return;
    fetch(`${API}/mobile/qr-gabung/cek?kelas=${encodeURIComponent(p.get('kelas') || '')}&t=${encodeURIComponent(p.get('t') || '')}`)
      .then((r) => { if (!r.ok) setQrKedaluwarsa(true); })
      .catch(() => setQrKedaluwarsa(true))
      .finally(() => setQrDiperiksa(true));
  }, []);

  useEffect(() => {
    const tangkap = (event: Event) => {
      event.preventDefault();
      setAcaraPasang(event);
      if (!localStorage.getItem('gameedu-popup-pasang-ditutup')) setTampilPopupPasang(true);
    };
    window.addEventListener('beforeinstallprompt', tangkap);
    return () => window.removeEventListener('beforeinstallprompt', tangkap);
  }, []);
  const [nis, setNis] = useState('');
  const [kodeRoom, setKodeRoom] = useState(() => localStorage.getItem('gameedu-halaman-room') || '');
  const [pesan, setPesan] = useState('');
  const [halamanRoom, setHalamanRoom] = useState(() => localStorage.getItem('gameedu-halaman-room') !== null);
  const [namaPanggilan, setNamaPanggilan] = useState(() => localStorage.getItem('gameedu-nama-panggilan') || '');
  const [tampilNotif, setTampilNotif] = useState(false);
  const [pesanRoom, setPesanRoom] = useState('');
  const [prosesRoom, setProsesRoom] = useState(false);
  const [pindaiQr, setPindaiQr] = useState(false);
  const [zoomKamera, setZoomKamera] = useState<{ nilai: number; min: number; max: number; langkah: number } | null>(null);
  const [pesertaTunggu, setPesertaTunggu] = useState<{ nama: string; tim?: string; siswaId: number }[]>([]);
  const [kabarTunggu, setKabarTunggu] = useState<{ id: number; teks: string }[]>([]);
  const [emotTerbang, setEmotTerbang] = useState<{ id: string; emot: string; nama: string; kiri: number }[]>([]);
  const [sesiMasuk, setSesiMasuk] = useState<Sesi | null>(() => {
    try { return JSON.parse(localStorage.getItem('gameedu-sesi-masuk') || 'null'); } catch { return null; }
  });
  const [soalArena, setSoalArena] = useState<SoalArena | null>(null);
  const [pilihanArena, setPilihanArena] = useState<number | null>(null);
  const [isianArena, setIsianArena] = useState('');
  const [jawabanTerkirim, setJawabanTerkirim] = useState(false);
  const [hasilArena, setHasilArena] = useState<HasilArena | null>(null);
  const [sisaDetikArena, setSisaDetikArena] = useState(0);
  const [hitungBerikutnya, setHitungBerikutnya] = useState<number | null>(null);
  const [poinArena, setPoinArena] = useState(0);
  const [petakSawah, setPetakSawah] = useState<PetakSawah[]>([]);
  const [timGiliran, setTimGiliran] = useState('A');
  const [kaptenId, setKaptenId] = useState<number | null>(null);
  const [petakPilihan, setPetakPilihan] = useState<PetakSawah | null>(null);
  const [suaraTim, setSuaraTim] = useState<Record<string, number>>({});
  const [pilihanSuara, setPilihanSuara] = useState<number | null>(null);
  const [jawabanTimAkhir, setJawabanTimAkhir] = useState<number | null>(null);
  const [statusArena, setStatusArena] = useState<{ tereliminasi?: boolean; jumlahSalah?: number; batasSalah?: number; sudahTebus?: boolean; biayaTebus?: number }>({});
  const [pesanHidup, setPesanHidup] = useState('');
  const [pilihanHidupkan, setPilihanHidupkan] = useState<{ kaptenId: number; teman: { siswaId: number; nama: string }[]; nilaiPetak: number } | null>(null);
  const [permainanSelesai, setPermainanSelesai] = useState<{ juara?: string; skorAkhir?: { siswaId: number; nama: string; poin: number }[] } | null>(null);
  const [papanSementara, setPapanSementara] = useState<{ siswaId: number; nama: string; poin: number }[]>([]);
  const [peringatanLayar, setPeringatanLayar] = useState(0);
  const [filterMapel, setFilterMapel] = useState('Semua');
  const latihanTersimpan = (() => { try { return JSON.parse(localStorage.getItem('gameedu-latihan-jalan') || 'null'); } catch { return null; } })();
  const [percobaanId, setPercobaanId] = useState<number | null>(latihanTersimpan?.percobaanId ?? null);
  const [kuisLatihan, setKuisLatihan] = useState<Latihan | null>(latihanTersimpan?.kuisLatihan ?? null);
  const [soalLatihan, setSoalLatihan] = useState<SoalLatihan[]>(latihanTersimpan?.soalLatihan ?? []);
  const [indeksLatihan, setIndeksLatihan] = useState(latihanTersimpan?.indeksLatihan ?? 0);
  const [pilihanLatihan, setPilihanLatihan] = useState<number | null>(latihanTersimpan?.pilihanLatihan ?? null);
  const [isianLatihan, setIsianLatihan] = useState(latihanTersimpan?.isianLatihan ?? '');
  const [yakinLatihan, setYakinLatihan] = useState(latihanTersimpan?.yakinLatihan ?? '');
  const [hasilJawabanLatihan, setHasilJawabanLatihan] = useState<HasilJawabanLatihan | null>(latihanTersimpan?.hasilJawabanLatihan ?? null);
  const [hasilLatihan, setHasilLatihan] = useState<HasilLatihan | null>(latihanTersimpan?.hasilLatihan ?? null);
  const [prosesLatihan, setProsesLatihan] = useState(false);
  const [hasilPerSoal, setHasilPerSoal] = useState<Record<number, boolean>>(latihanTersimpan?.hasilPerSoal ?? {});
  const [tampilPetunjuk, setTampilPetunjuk] = useState(false);
  const [tampilPembahasan, setTampilPembahasan] = useState(false);
  const [modeUlangSalah, setModeUlangSalah] = useState(latihanTersimpan?.modeUlangSalah ?? false);
  const [kunciUlang, setKunciUlang] = useState<Record<number, { opsiId?: number; teks?: string; huruf?: string }>>(latihanTersimpan?.kunciUlang ?? {});
  useEffect(() => {
    if (!kuisLatihan) { localStorage.removeItem('gameedu-latihan-jalan'); return; }
    localStorage.setItem('gameedu-latihan-jalan', JSON.stringify({ percobaanId, kuisLatihan, soalLatihan, indeksLatihan, pilihanLatihan, isianLatihan, yakinLatihan, hasilJawabanLatihan, hasilLatihan, hasilPerSoal, modeUlangSalah, kunciUlang }));
  }, [percobaanId, kuisLatihan, soalLatihan, indeksLatihan, pilihanLatihan, isianLatihan, yakinLatihan, hasilJawabanLatihan, hasilLatihan, hasilPerSoal, modeUlangSalah, kunciUlang]);
  const socketRef = useRef<Socket | null>(null);
  const mulaiSoalRef = useRef(0);
  const videoPindaiRef = useRef<HTMLVideoElement | null>(null);
  const batalPindaiRef = useRef(false);
  const trekKameraRef = useRef<MediaStreamTrack | null>(null);
  const cubitRef = useRef<{ jarak: number; zoom: number } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      api<Beranda>('/mobile/beranda', token),
      api<Latihan[]>('/mobile/latihan', token),
      api<{ peringkatSiswa: Peringkat[]; peringkatTim: PeringkatTim[] }>('/mobile/peringkat?periode=minggu', token),
    ]).then(([dataBeranda, dataLatihan, dataPeringkat]) => {
      setBeranda(dataBeranda);
      setLatihan(dataLatihan);
      setPeringkat(dataPeringkat.peringkatSiswa);
      setPeringkatTim(dataPeringkat.peringkatTim || []);
      setError('');
    }).catch((err: Error) => {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      setError(err.message);
    });
  }, [token]);

  useEffect(() => {
    if (!token || tab !== 'peringkat') return;
    api<{ peringkatSiswa: Peringkat[]; peringkatTim: PeringkatTim[] }>(`/mobile/peringkat?periode=${periodePeringkat}`, token)
      .then((data) => { setPeringkat(data.peringkatSiswa); setPeringkatTim(data.peringkatTim || []); })
      .catch(() => {});
  }, [token, tab, periodePeringkat]);

  useEffect(() => {
    if (!sesiMasuk || !token) return undefined;
    const socket = io(API.replace(/\/api$/, ''), { auth: { token } });
    socketRef.current = socket;
    socket.on('connect', () => socket.emit('room:join', { kodeRoom: sesiMasuk.kodeRoom, namaPanggilan, pelanggaran: Number(localStorage.getItem(`gameedu-pelanggaran-${sesiMasuk.kodeRoom}`) || 0) }));
    socket.on('room:presence', (daftar: { nama: string; tim?: string; siswaId: number }[]) => setPesertaTunggu(Array.isArray(daftar) ? daftar : []));
    const tambahKabar = (teks: string) => {
      const id = Date.now() + Math.random();
      setKabarTunggu((prev) => [...prev.slice(-2), { id, teks }]);
      window.setTimeout(() => setKabarTunggu((prev) => prev.filter((item) => item.id !== id)), 4200);
    };
    socket.on('room:player-joined', (data: { nama: string }) => tambahKabar(`${data.nama} masuk room`));
    socket.on('room:player-left', (data: { nama: string }) => tambahKabar(`${data.nama} keluar room`));
    socket.on('room:emot', (data: { id: string; emot: string; nama: string }) => {
      const item = { ...data, kiri: 12 + Math.random() * 68 };
      setEmotTerbang((prev) => [...prev.slice(-11), item]);
      window.setTimeout(() => setEmotTerbang((prev) => prev.filter((x) => x.id !== data.id)), 2600);
    });
    socket.on('question:show', (soal: SoalArena) => {
      setSoalArena(soal);
      setPilihanArena(null);
      setIsianArena('');
      setJawabanTerkirim(false);
      setHasilArena(null);
      setHitungBerikutnya(null);
      setPermainanSelesai(null);
      setSisaDetikArena(Number(soal.sisaDetik ?? soal.durasiDetik ?? 30));
      setSuaraTim({});
      setPilihanSuara(null);
      setJawabanTimAkhir(null);
      setPesanHidup('');
      if (soal.timGiliran) setTimGiliran(soal.timGiliran);
      mulaiSoalRef.current = Date.now();
    });
    socket.on('answer:result', (hasil: HasilArena) => {
      if (hasil && typeof hasil.totalPoin === 'number') setPoinArena(hasil.totalPoin);
      if (hasil && 'tereliminasi' in hasil) setStatusArena({ tereliminasi: hasil.tereliminasi, jumlahSalah: hasil.jumlahSalah, batasSalah: hasil.batasSalah, sudahTebus: hasil.sudahTebus, biayaTebus: hasil.biayaTebus });
      if (hasil && ('benar' in hasil || 'poin' in hasil)) { setHasilArena(hasil); if ('benar' in hasil) bunyiHasil(Boolean(hasil.benar)); }
      else setHasilArena((prev) => ({ ...(prev || {}), ...hasil }));
    });
    socket.on('question:countdown', (data: { detik: number | null }) => setHitungBerikutnya(data.detik));
    socket.on('sawah:update', (data: { petak: PetakSawah[]; timGiliran: string; fase?: string; kaptenId?: number | null }) => { if (data.kaptenId) setKaptenId(data.kaptenId);
      setPetakSawah(data.petak || []);
      setTimGiliran(data.timGiliran || 'A');
      setPetakPilihan(null);
      if (data.fase === 'pilih') {
        setSoalArena(null);
        setHasilArena(null);
      }
    });
    socket.on('sawah:suara', (data: { hitung: Record<string, number> }) => setSuaraTim(data.hitung || {}));
    socket.on('sawah:final', (data: { opsiId: number | null; isian?: string | null }) => { setJawabanTimAkhir(data.opsiId || -1); setJawabanTerkirim(true); });
    socket.on('arena:status', (data: { tereliminasi?: boolean; jumlahSalah?: number; sudahTebus?: boolean; totalPoin?: number; biayaTebus?: number; dihidupkan?: boolean }) => {
      if (data.dihidupkan) setPesanHidup('Kamu dihidupkan oleh timmu. Kamu bisa vote lagi.');
      setStatusArena((prev) => ({ ...prev, ...data }));
      if (typeof data.totalPoin === 'number') setPoinArena(data.totalPoin);
      setHasilArena((prev) => prev ? { ...prev, tereliminasi: data.tereliminasi, sudahTebus: data.sudahTebus, totalPoin: data.totalPoin ?? prev.totalPoin, jumlahSalah: data.jumlahSalah ?? prev.jumlahSalah } : prev);
    });
    socket.on('sawah:pilihan-hidupkan', (data: { kaptenId: number; teman: { siswaId: number; nama: string }[]; nilaiPetak: number }) => setPilihanHidupkan(data));
    socket.on('sawah:hadiah-dipilih', () => setPilihanHidupkan(null));
    socket.on('leaderboard:update', (papan: { siswaId: number; nama: string; poin: number }[]) => setPapanSementara(Array.isArray(papan) ? papan : []));
    socket.on('game:end', (hasil: { juara?: string; skorAkhir?: { siswaId: number; nama: string; poin: number }[] }) => setPermainanSelesai(hasil || {}));
    socket.on('game:lobi', () => {
      setSoalArena(null);
      setHasilArena(null);
      setPermainanSelesai(null);
      setPilihanArena(null);
      setIsianArena('');
      setJawabanTerkirim(false);
      setPilihanHidupkan(null);
      setPoinArena(0);
      setSisaDetikArena(0);
      setPeringatanLayar(0);
      localStorage.removeItem(`gameedu-pelanggaran-${sesiMasuk.kodeRoom}`);
    });
    return () => { socket.disconnect(); socketRef.current = null; };
  }, [sesiMasuk, token, namaPanggilan]);

  useEffect(() => {
    if (soalArena && !hasilArena && sisaDetikArena >= 1 && sisaDetikArena <= 3) {
      try {
        const ctx = ambilKonteksSuara();
        if (ctx) {
          const osilator = ctx.createOscillator();
          const penguat = ctx.createGain();
          osilator.type = 'sine';
          osilator.frequency.value = sisaDetikArena === 1 ? 1046 : 784;
          penguat.gain.setValueAtTime(0.14, ctx.currentTime);
          penguat.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (sisaDetikArena === 1 ? 0.4 : 0.18));
          osilator.connect(penguat).connect(ctx.destination);
          osilator.start();
          osilator.stop(ctx.currentTime + 0.45);
        }
      } catch { /* suara tidak didukung */ }
    }
  }, [sisaDetikArena, soalArena, hasilArena]);

  useEffect(() => {
    if (!soalArena || hasilArena || sisaDetikArena <= 0) return undefined;
    const timer = window.setInterval(() => setSisaDetikArena((detik) => Math.max(0, detik - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [soalArena, hasilArena, sisaDetikArena]);

  useEffect(() => {
    if (!soalArena || hasilArena) return undefined;
    let terakhir = 0;
    const tinggiAwal = window.innerHeight;
    const catat = () => {
      const sekarang = Date.now();
      if (sekarang - terakhir < 3000) return;
      terakhir = sekarang;
      setPeringatanLayar((jumlah) => { const baru = jumlah + 1; if (sesiMasuk) localStorage.setItem(`gameedu-pelanggaran-${sesiMasuk.kodeRoom}`, String(baru)); return baru; });
      socketRef.current?.emit('room:keluar-layar');
    };
    const saatSembunyi = () => { if (document.visibilityState === 'hidden') catat(); };
    const saatUkuran = () => { if (window.innerHeight < tinggiAwal * 0.72) catat(); };
    document.addEventListener('visibilitychange', saatSembunyi);
    window.addEventListener('blur', catat);
    window.addEventListener('pagehide', catat);
    window.addEventListener('resize', saatUkuran);
    return () => {
      document.removeEventListener('visibilitychange', saatSembunyi);
      window.removeEventListener('blur', catat);
      window.removeEventListener('pagehide', catat);
      window.removeEventListener('resize', saatUkuran);
    };
  }, [soalArena, hasilArena]);

  function kirimJawabanArena(opsiId?: number) {
    if (!soalArena || jawabanTerkirim) return;
    const pilihan = opsiId ?? pilihanArena;
    if (!pilihan && !isianArena.trim()) return;
    if (opsiId) setPilihanArena(opsiId);
    socketRef.current?.emit('answer:submit', {
      soalId: soalArena.soalId,
      opsiId: pilihan,
      isian: isianArena.trim() || null,
      waktuMs: Date.now() - mulaiSoalRef.current,
    });
    setJawabanTerkirim(true);
  }

  const saya = useMemo(() => peringkat.find((item) => item.adalahSaya), [peringkat]);
  const sesiAktif = beranda?.sesiBerlangsung.find((item) => item.status === 'berlangsung') || beranda?.sesiBerlangsung[0];

  const [pesanFoto, setPesanFoto] = useState('');

  async function gantiFoto(event: React.ChangeEvent<HTMLInputElement>) {
    const berkas = event.target.files?.[0];
    event.target.value = '';
    if (!berkas) return;
    if (berkas.size > 1024 * 1024) { setPesanFoto('Foto maksimal 1 MB.'); return; }
    const fotoProfil = await new Promise<string>((resolve, reject) => {
      const pembaca = new FileReader();
      pembaca.onload = () => resolve(String(pembaca.result || ''));
      pembaca.onerror = reject;
      pembaca.readAsDataURL(berkas);
    });
    try {
      await api('/mobile/foto', token, { method: 'PUT', body: JSON.stringify({ fotoProfil }) });
      setBeranda((prev) => prev ? { ...prev, siswa: { ...prev.siswa, fotoProfil } } : prev);
      setPesanFoto('Foto berhasil diganti.');
    } catch (err) {
      setPesanFoto(err instanceof Error ? err.message : 'Gagal mengganti foto');
    }
  }

  async function masuk(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const data = await api<{ token: string }>('/mobile/masuk', undefined, {
        method: 'POST',
        body: JSON.stringify({ kodeKelas, nis }),
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setTab('beranda');
      setToken(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk');
    }
  }

  async function daftar(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const data = await api<{ token: string }>('/mobile/daftar', undefined, {
        method: 'POST',
        body: JSON.stringify({ kodeKelas, nama: namaDaftar, nis, tokenQr: new URLSearchParams(window.location.search).get('t') || '' }),
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setTab('beranda');
      setToken(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal bergabung');
    }
  }

  async function mulaiLatihan(item: Latihan) {
    setProsesLatihan(true);
    setPesan('');
    try {
      const data = await api<{ percobaan: { id: number }; soal: SoalLatihan[]; terjawabSoalIds: number[]; hasilTerjawab?: { soalId: number; benar: boolean }[] }>(`/mobile/latihan/${item.id}/mulai`, token, { method: 'POST' });
      const terjawab = new Set((data.terjawabSoalIds || []).map(Number));
      const indeks = data.soal.findIndex((soal) => !terjawab.has(Number(soal.id)));
      setPercobaanId(data.percobaan.id);
      setKuisLatihan(item);
      setSoalLatihan(data.soal);
      setIndeksLatihan(indeks >= 0 ? indeks : 0);
      setPilihanLatihan(null);
      setIsianLatihan('');
      setYakinLatihan('');
      setHasilJawabanLatihan(null);
      setHasilLatihan(null);
      setModeUlangSalah(false);
      setTampilPetunjuk(false);
      setHasilPerSoal(Object.fromEntries((data.hasilTerjawab || []).map((item) => [Number(item.soalId), item.benar])));
      mulaiSoalRef.current = Date.now();
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal memulai latihan');
    } finally {
      setProsesLatihan(false);
    }
  }

  async function jawabLatihan() {
    const soal = soalLatihan[indeksLatihan];
    if (!soal || hasilJawabanLatihan) return;
    if (!pilihanLatihan && !isianLatihan.trim()) return;
    if (modeUlangSalah) {
      const kunci = kunciUlang[soal.id];
      const benar = pilihanLatihan ? pilihanLatihan === kunci?.opsiId : isianLatihan.trim().toLowerCase() === String(kunci?.teks || '').trim().toLowerCase();
      bunyiHasil(benar);
      setHasilJawabanLatihan({ benar, kunci: kunci?.opsiId ? { opsiId: kunci.opsiId, huruf: kunci.huruf || '', teks: kunci.teks || '' } : null });
      setHasilPerSoal((lama) => ({ ...lama, [soal.id]: benar }));
      return;
    }
    if (!percobaanId) return;
    setProsesLatihan(true);
    setPesan('');
    try {
      const data = await api<HasilJawabanLatihan>(`/mobile/latihan/percobaan/${percobaanId}/jawab`, token, {
        method: 'POST',
        body: JSON.stringify({ soalId: soal.id, opsiId: pilihanLatihan, isian: isianLatihan.trim() || null, yakin: yakinLatihan, waktuMs: Date.now() - mulaiSoalRef.current }),
      });
      setHasilJawabanLatihan(data);
      bunyiHasil(Boolean(data.benar));
      setHasilPerSoal((lama) => ({ ...lama, [soal.id]: data.benar }));
      if (kuisLatihan) {
        setLatihan((daftar) => daftar.map((item) => item.id === kuisLatihan.id ? { ...item, progresTerjawab: Math.max(item.progresTerjawab || 0, indeksLatihan + 1) } : item));
      }
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal mengirim jawaban');
    } finally {
      setProsesLatihan(false);
    }
  }

  async function lanjutLatihan() {
    if (indeksLatihan + 1 < soalLatihan.length) {
      setIndeksLatihan(indeksLatihan + 1);
      setPilihanLatihan(null);
      setIsianLatihan('');
      setYakinLatihan('');
      setHasilJawabanLatihan(null);
      setTampilPetunjuk(false);
      mulaiSoalRef.current = Date.now();
      return;
    }
    if (modeUlangSalah && hasilLatihan) {
      const benar = soalLatihan.filter((soal) => hasilPerSoal[soal.id]).length;
      setHasilLatihan({
        ...hasilLatihan,
        nilai: soalLatihan.length ? Math.round((benar / soalLatihan.length) * 100) : 0,
        jumlahBenar: benar,
        jumlahSalah: soalLatihan.length - benar,
        totalSoal: soalLatihan.length,
        semuaJawaban: soalLatihan.map((soal, index) => ({ nomor: index + 1, soalId: soal.id, benar: Boolean(hasilPerSoal[soal.id]) })),
        nomorSalah: hasilLatihan.nomorSalah.filter((item) => !hasilPerSoal[item.soalId]),
        miskonsepsi: [],
      });
      setModeUlangSalah(false);
      setPercobaanId(null);
      return;
    }
    if (!percobaanId) return;
    setProsesLatihan(true);
    try {
      const data = await api<HasilLatihan>(`/mobile/latihan/percobaan/${percobaanId}/hasil`, token);
      setHasilLatihan(data);
      setTampilPembahasan(false);
      const daftar = await api<Latihan[]>('/mobile/latihan', token);
      setLatihan(daftar);
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal mengambil hasil latihan');
    } finally {
      setProsesLatihan(false);
    }
  }

  function ulangiSoalSalah() {
    if (!hasilLatihan) return;
    const idSalah = new Set(hasilLatihan.nomorSalah.map((item) => Number(item.soalId)));
    const soalSalah = soalLatihan.filter((soal) => idSalah.has(Number(soal.id)));
    if (soalSalah.length === 0) return;
    setKunciUlang(Object.fromEntries(hasilLatihan.nomorSalah.map((item) => [Number(item.soalId), { opsiId: item.kunciOpsiId, teks: item.kunciTeks, huruf: item.kunci?.split('.')[0] }])));
    setSoalLatihan(soalSalah);
    setIndeksLatihan(0);
    setPilihanLatihan(null);
    setIsianLatihan('');
    setYakinLatihan('');
    setHasilJawabanLatihan(null);
    setHasilPerSoal({});
    setModeUlangSalah(true);
    setPercobaanId(-1);
    mulaiSoalRef.current = Date.now();
  }

  async function tutupLatihan() {
    try {
      const daftar = await api<Latihan[]>("/mobile/latihan", token);
      setLatihan(daftar);
    } catch {
      // Progres lokal sudah diperbarui setiap jawaban, jadi tetap tampil tanpa refresh.
    }
    setPercobaanId(null);
    setKuisLatihan(null);
    setSoalLatihan([]);
    setHasilLatihan(null);
    setHasilJawabanLatihan(null);
  }

  async function gabung(kode = kodeRoom) {
    if (!kode.trim()) return null;
    try {
      const data = await api<{ sesi: Sesi }>('/mobile/sesi/gabung', token, {
        method: 'POST',
        body: JSON.stringify({ kodeRoom: kode.trim() }),
      });
      setPesan(`Berhasil bergabung ke ${data.sesi.nama}. Tunggu guru memulai permainan.`);
      return data.sesi;
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal bergabung');
      return null;
    }
  }

  function bukaRoom(kode = kodeRoom) {
    setKodeRoom(kode.replace(/\D/g, '').slice(0, 6));
    setNamaPanggilan((nama) => nama || beranda?.siswa.nama.split(' ')[0] || '');
    setPesanRoom('');
    localStorage.setItem('gameedu-halaman-room', kode.replace(/\D/g, '').slice(0, 6));
    setHalamanRoom(true);
  }

  async function masukArena(event: FormEvent) {
    event.preventDefault();
    if (kodeRoom.length !== 6) { setPesanRoom('Kode room harus 6 angka.'); return; }
    if (!namaPanggilan.trim()) { setPesanRoom('Isi nama panggilan dulu.'); return; }
    setProsesRoom(true);
    setPesanRoom('');
    const sesi = await gabung(kodeRoom);
    setProsesRoom(false);
    if (sesi) { setSesiMasuk(sesi); localStorage.setItem('gameedu-sesi-masuk', JSON.stringify(sesi)); localStorage.removeItem('gameedu-halaman-room'); setHalamanRoom(false); }
    else setPesanRoom('Gagal masuk arena. Periksa kode roomnya.');
  }

  async function ubahZoomKamera(nilai: number) {
    const trek = trekKameraRef.current;
    if (!trek || !zoomKamera) return;
    const baru = Math.min(zoomKamera.max, Math.max(zoomKamera.min, nilai));
    setZoomKamera({ ...zoomKamera, nilai: baru });
    try { await trek.applyConstraints({ advanced: [{ zoom: baru } as any] }); } catch { /* zoom tidak didukung */ }
  }

  function jarakCubit(event: any) {
    const [a, b] = event.touches;
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  function cubitMulai(event: any) {
    if (event.touches.length === 2 && zoomKamera) cubitRef.current = { jarak: jarakCubit(event), zoom: zoomKamera.nilai };
  }
  function cubitGeser(event: any) {
    if (event.touches.length !== 2 || !cubitRef.current || !zoomKamera) return;
    event.preventDefault();
    ubahZoomKamera(cubitRef.current.zoom * (jarakCubit(event) / cubitRef.current.jarak));
  }
  function cubitSelesai() { cubitRef.current = null; }

  async function mulaiPindaiQr() {
    const Detektor = (window as any).BarcodeDetector;
    if (!Detektor || !navigator.mediaDevices?.getUserMedia) {
      setPesanRoom('Pindai QR belum didukung browser ini. Ketik kode roomnya saja.');
      return;
    }
    batalPindaiRef.current = false;
    setPindaiQr(true);
    setPesanRoom('Arahkan kamera ke QR di smartboard.');
    let stream: MediaStream | null = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      const trek = stream.getVideoTracks()[0];
      trekKameraRef.current = trek;
      const kemampuan: any = trek.getCapabilities ? trek.getCapabilities() : {};
      if (kemampuan.zoom) {
        setZoomKamera({ nilai: kemampuan.zoom.min, min: kemampuan.zoom.min, max: kemampuan.zoom.max, langkah: kemampuan.zoom.step || 0.1 });
      } else setZoomKamera(null);
      await new Promise((resolve) => setTimeout(resolve, 50));
      const video = videoPindaiRef.current;
      if (!video) throw new Error('pratinjau kamera tidak ada');
      video.srcObject = stream;
      await video.play();
      const detektor = new Detektor({ formats: ['qr_code'] });
      const batas = Date.now() + 30000;
      while (Date.now() < batas && !batalPindaiRef.current) {
        const hasil = await detektor.detect(video);
        const teks = hasil?.[0]?.rawValue || '';
        const kode = teks.replace(/\D/g, '').slice(-6);
        if (kode.length === 6) {
          setKodeRoom(kode);
          localStorage.setItem('gameedu-halaman-room', kode);
          setPesanRoom('Kode room terbaca. Periksa nama panggilan, lalu masuk arena.');
          break;
        }
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
      if (batalPindaiRef.current) setPesanRoom('Pindai QR dihentikan. Ketik kode roomnya saja.');
      else if (Date.now() >= batas) setPesanRoom('QR belum terbaca. Coba lagi atau ketik kode roomnya.');
    } catch {
      setPesanRoom('Kamera tidak bisa dibuka. Izinkan kamera atau ketik kode roomnya.');
    } finally {
      stream?.getTracks().forEach((track) => track.stop());
      trekKameraRef.current = null;
      setZoomKamera(null);
      setPindaiQr(false);
    }
  }

  if (loading) return <Splash />;

  if (!token || !beranda) {
    if (modeDaftar && !qrDiperiksa) return <Splash />;
    if (modeDaftar && qrKedaluwarsa) {
      return (
        <main className="login">
          <Logo />
          <h1>GameEdu</h1>
          <p>Link pendaftaran sudah kedaluwarsa.</p>
          <p>Link dari QR guru hanya berlaku 5 menit. Minta guru menampilkan QR baru, lalu pindai lagi.</p>
          <button type="button" onClick={() => { setModeDaftar(false); setQrKedaluwarsa(false); window.history.replaceState(null, '', window.location.pathname); }}>
            Masuk sebagai siswa
          </button>
        </main>
      );
    }
    return (
      <main className="login">
        <Logo />
        <h1>GameEdu</h1>
        <p>{modeDaftar ? 'Gabung kelas sebagai siswa baru' : 'Masuk sebagai siswa'}</p>
        <form onSubmit={modeDaftar ? daftar : masuk}>
          <label>Kode kelas<input value={kodeKelas} onChange={(e) => setKodeKelas(e.target.value.toUpperCase())} placeholder="Contoh: KLS-7Q2" required /></label>
          {modeDaftar && <label>Nama lengkap<input value={namaDaftar} onChange={(e) => setNamaDaftar(e.target.value)} placeholder="Nama kamu" required /></label>}
          <label>NIS<input value={nis} onChange={(e) => setNis(e.target.value)} inputMode="numeric" placeholder="Nomor induk siswa" required /></label>
          {error && <div className="error">{error}</div>}
          <button type="submit">{modeDaftar ? 'Gabung kelas' : 'Masuk'}</button>
        </form>
        {modeDaftar && (
          <button type="button" className="login-ganti" onClick={() => { setModeDaftar(false); setError(''); }}>
            Sudah terdaftar? Masuk di sini
          </button>
        )}
        <button type="button" className="login-ganti" onClick={pasangAplikasi}>
          Pasang aplikasi GameEdu di HP ini
        </button>
        {petunjukPasang && (
          <p className="petunjuk-pasang">Ketuk menu titik tiga di kanan atas Chrome, lalu pilih Pasang aplikasi atau Tambahkan ke layar utama.</p>
        )}
                {tampilPopupPasang && acaraPasang && (
          <div className="popup-pasang" role="dialog" aria-label="Pasang aplikasi GameEdu">
            <img src="/icon-192.png" alt="" />
            <div>
              <strong>Pasang GameEdu</strong>
              <small>Buka lebih cepat dari layar utama HP</small>
            </div>
            <button type="button" className="popup-pasang-utama" onClick={async () => { setTampilPopupPasang(false); await pasangAplikasi(); }}>Pasang</button>
            <button type="button" className="popup-pasang-tutup" aria-label="Tutup" onClick={() => { localStorage.setItem('gameedu-popup-pasang-ditutup', '1'); setTampilPopupPasang(false); }}>×</button>
          </div>
        )}
        <small>Main sambil mikir</small>
      </main>
    );
  }

  if (hasilLatihan && kuisLatihan && !modeUlangSalah) {
    const namaDepan = beranda?.siswa.nama.split(' ')[0] || 'Siswa';
    const durasi = hasilLatihan.durasiDetik || 0;
    const grupBloom = [
      { label: 'C1-C2', blooms: ['C1', 'C2'], warna: 'tosca' },
      { label: 'C3', blooms: ['C3'], warna: 'biru' },
      { label: 'C4', blooms: ['C4'], warna: 'oranye' },
      { label: 'C5-C6', blooms: ['C5', 'C6'], warna: 'ungu' },
    ].map((grup) => {
      const items = (hasilLatihan.akurasiBloom || []).filter((item) => grup.blooms.includes(item.bloom));
      const total = items.reduce((jumlah, item) => jumlah + item.total, 0);
      const benar = items.reduce((jumlah, item) => jumlah + item.benar, 0);
      return { ...grup, total, persen: total ? Math.round((benar / total) * 100) : 0 };
    }).filter((grup) => grup.total > 0);
    const nomorYakinSalah = (hasilLatihan.miskonsepsi || []).map((item) => item.nomor);
    return (
      <main className="mobile latihan-main hasil-main">
        <div className="hasil-atas"><h1>Hasil latihan</h1><button type="button" aria-label="Tutup hasil" onClick={tutupLatihan}>×</button></div>
        <section className="hasil-biru">
          <div className="lingkar-nilai"><strong>{hasilLatihan.nilai}</strong></div>
          <div>
            <h2>{hasilLatihan.nilai >= 80 ? 'Bagus' : hasilLatihan.nilai >= 60 ? 'Terus berlatih' : 'Tetap semangat'}, {namaDepan}!</h2>
            <p>{kuisLatihan.judul} · {hasilLatihan.jumlahBenar} dari {hasilLatihan.totalSoal} benar</p>
            <p>{Math.floor(durasi / 60)} mnt {durasi % 60} dtk · +{hasilLatihan.poin ?? hasilLatihan.jumlahBenar * 20} poin</p>
          </div>
        </section>
        {grupBloom.length > 0 && (
          <section className="panel-hasil">
            <h2>Per level berpikir</h2>
            {grupBloom.map((grup) => (
              <div className="baris-bloom" key={grup.label}><span>{grup.label}</span><div><i className={grup.warna} style={{ width: `${grup.persen}%` }} /></div><strong>{grup.persen}%</strong></div>
            ))}
          </section>
        )}
        {nomorYakinSalah.length > 0 && (
          <section className="catatan-yakin">
            <span>💡</span>
            <p>Kamu <strong>yakin</strong> di {nomorYakinSalah.length} soal yang ternyata salah. Coba bahas ulang soal nomor {nomorYakinSalah.join(' dan ')} sebelum lanjut.</p>
          </section>
        )}
        <h2 className="judul-jawabanmu">Jawabanmu</h2>
        <div className="grid-jawaban">
          {(hasilLatihan.semuaJawaban || []).map((item) => (
            <button key={item.nomor} type="button" className={item.benar ? 'benar' : 'salah'} onClick={() => setTampilPembahasan(true)}>{item.nomor}</button>
          ))}
        </div>
        {tampilPembahasan && hasilLatihan.nomorSalah.map((item) => (
          <article className="salah-latihan" key={item.nomor}>
            <strong>Soal {item.nomor}: {item.teks}</strong>
            <span>Jawabanmu: {item.jawabanSiswa || 'Tidak dijawab'}</span>
            <span>Kunci: {item.kunci || '-'}</span>
            {item.pembahasan && <span>{item.pembahasan}</span>}
          </article>
        ))}
        {hasilLatihan.jumlahSalah > 0 ? (
          <button className="latihan-utama" type="button" onClick={ulangiSoalSalah}>Ulangi {hasilLatihan.jumlahSalah} soal yang salah</button>
        ) : (
          <button className="latihan-utama" type="button" onClick={tutupLatihan}>Selesai</button>
        )}
        <div className="hasil-aksi-bawah">
          <button type="button" onClick={() => setTampilPembahasan(!tampilPembahasan)}>Lihat pembahasan</button>
          <button type="button" onClick={() => { tutupLatihan(); setTab('peringkat'); }}>Peringkat</button>
        </div>
      </main>
    );
  }

  if (percobaanId && kuisLatihan && soalLatihan[indeksLatihan]) {
    const soal = soalLatihan[indeksLatihan];
    return (
      <main className="mobile latihan-main soal-main">
        <div className="soal-atas">
          <button type="button" aria-label="Keluar latihan" onClick={tutupLatihan}>‹</button>
          <div><strong>{kuisLatihan.judul}</strong><small>Soal {indeksLatihan + 1} dari {soalLatihan.length} · level {soal.bloom} · Poin {Object.values(hasilPerSoal).filter(Boolean).length * 20}</small></div>
        </div>
        <div className="segmen-progres">
          {soalLatihan.map((item, index) => (
            <i key={item.id} className={index === indeksLatihan ? 'sekarang' : hasilPerSoal[item.id] === true ? 'benar' : hasilPerSoal[item.id] === false ? 'salah' : ''} />
          ))}
        </div>
        <section className="kartu-soal"><h1>{soal.teks}</h1></section>
        {soal.opsi.length > 0 ? (
          <div className="latihan-opsi">
            {soal.opsi.map((opsi) => {
              const adalahKunci = hasilJawabanLatihan?.kunci?.opsiId === opsi.id;
              const adalahPilihan = pilihanLatihan === opsi.id;
              return (
                <button key={opsi.id} type="button" disabled={Boolean(hasilJawabanLatihan)} className={`${adalahPilihan ? 'dipilih' : ''} ${hasilJawabanLatihan && adalahKunci ? 'kunci-benar' : ''} ${hasilJawabanLatihan && adalahPilihan && !adalahKunci ? 'pilihan-salah' : ''}`} onClick={() => setPilihanLatihan(opsi.id)}>
                  <span>{opsi.huruf}</span><strong>{opsi.teks}</strong>
                  {hasilJawabanLatihan && adalahKunci && <em>Benar</em>}
                  {hasilJawabanLatihan && adalahPilihan && !adalahKunci && <em>Jawabanmu</em>}
                </button>
              );
            })}
          </div>
        ) : (
          <input className="latihan-isian" value={isianLatihan} onChange={(e) => setIsianLatihan(e.target.value)} placeholder="Tulis jawabanmu" disabled={Boolean(hasilJawabanLatihan)} />
        )}
        {!hasilJawabanLatihan && (
          <div className="yakin-baru">
            <span>Seberapa yakin dengan jawabanmu?</span>
            <div>
              {([['ragu', 'Ragu'], ['cukup', 'Cukup yakin'], ['yakin', 'Yakin']] as const).map(([nilai, label]) => (
                <button key={nilai} type="button" className={yakinLatihan === nilai ? 'aktif' : ''} onClick={() => setYakinLatihan(nilai)}>{label}</button>
              ))}
            </div>
          </div>
        )}
        {tampilPetunjuk && !hasilJawabanLatihan && <div className="petunjuk-soal">Petunjuk: {soal.petunjuk || `baca soal pelan-pelan, cari kata kuncinya, lalu cocokkan dengan pilihan yang paling tepat. Level soal ini ${soal.bloom} (${soal.kesulitan}).`}</div>}
        {pesan && <div className="error">{pesan}</div>}
        {hasilJawabanLatihan && (
          <div className={hasilJawabanLatihan.benar ? 'pembahasan-soal benar' : 'pembahasan-soal salah'}>
            <strong>{hasilJawabanLatihan.benar ? 'Benar!' : `Belum tepat.${hasilJawabanLatihan.kunci ? ` Jawaban yang benar: ${hasilJawabanLatihan.kunci.huruf} (${hasilJawabanLatihan.kunci.teks})` : ''}`}</strong>
            {hasilJawabanLatihan.pembahasan && <span>{hasilJawabanLatihan.pembahasan}</span>}
          </div>
        )}
        <div className="soal-aksi-bawah">
          {!hasilJawabanLatihan && <button type="button" onClick={() => setTampilPetunjuk(!tampilPetunjuk)}>Petunjuk</button>}
          {hasilJawabanLatihan ? (
            <button className="utama" type="button" disabled={prosesLatihan} onClick={lanjutLatihan}>{indeksLatihan + 1 < soalLatihan.length ? 'Soal berikutnya' : 'Lihat hasil'}</button>
          ) : (
            <button className="utama" type="button" disabled={prosesLatihan || !yakinLatihan || (!pilihanLatihan && !isianLatihan.trim())} onClick={jawabLatihan}>{prosesLatihan ? 'Memeriksa...' : 'Periksa jawaban'}</button>
          )}
        </div>
      </main>
    );
  }

  if (sesiMasuk && permainanSelesai) {
    return (
      <main className="room ruang-tunggu">
        <div className="tunggu-centang">★</div>
        <h1>Permainan selesai</h1>
        <p>{permainanSelesai.juara ? `Juara: ${permainanSelesai.juara}` : 'Terima kasih sudah bermain.'}</p>
        {(permainanSelesai.skorAkhir || []).length > 0 && (() => {
          const skor = permainanSelesai.skorAkhir || [];
          const inisial = (nama: string) => nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();
          const warna = ['tosca', 'oranye', 'ungu', 'pink'];
          return (
            <section className="arena-akhir">
              <h2>Peringkat akhir kuis ini</h2>
              <div className="podium">
                {[skor[1], skor[0], skor[2]].filter(Boolean).map((item) => {
                  const peringkatItem = skor.indexOf(item) + 1;
                  const adalahSaya = Number(item.siswaId) === Number(beranda.siswa.id);
                  return (
                    <div key={item.siswaId} className={`podium-item juara-${peringkatItem}`}>
                      <div className={`podium-avatar ${warna[(peringkatItem - 1) % 4]} ${adalahSaya ? 'saya' : ''}`}>{inisial(item.nama)}</div>
                      <strong>{item.nama.split(' ')[0]}{adalahSaya ? ' (kamu)' : ''}</strong>
                      <small>{item.poin || 0} poin</small>
                      <div className="podium-blok">{peringkatItem}</div>
                    </div>
                  );
                })}
              </div>
              <div className="peringkat-daftar arena-akhir-daftar">
                {skor.slice(3).map((item, index) => (
                  <article key={item.siswaId} className={Number(item.siswaId) === Number(beranda.siswa.id) ? 'saya' : ''}>
                    <span className="peringkat-nomor">{index + 4}</span>
                    <span className="peringkat-inisial">{inisial(item.nama)}</span>
                    <strong>{item.nama}{Number(item.siswaId) === Number(beranda.siswa.id) ? ' (kamu)' : ''}</strong>
                    <b>{item.poin || 0}</b>
                  </article>
                ))}
              </div>
            </section>
          );
        })()}
        <button className="room-masuk tunggu-kembali" type="button" onClick={() => { setSesiMasuk(null); localStorage.removeItem('gameedu-sesi-masuk'); setSoalArena(null); setPermainanSelesai(null); }}>Kembali ke dashboard</button>
      </main>
    );
  }

  if (sesiMasuk && sesiMasuk.template === 'rebut_sawah' && petakSawah.length > 0 && !soalArena) {
    const timSaya = beranda.siswa.tim || 'A';
    const giliranSaya = timGiliran === timSaya;
    const sayaKapten = !kaptenId || Number(kaptenId) === Number(beranda.siswa.id);
    const milik = new Set(petakSawah.filter((item) => item.timPemilik === timGiliran).map((item) => `${item.baris},${item.kolom}`));
    const adalahTunas = (item: PetakSawah) => !item.timPemilik && [[item.baris - 1, item.kolom], [item.baris + 1, item.kolom], [item.baris, item.kolom - 1], [item.baris, item.kolom + 1]].some(([b, k]) => milik.has(`${b},${k}`));
    const warna = WARNA_TIM[timGiliran] || WARNA_TIM.A;
    return (
      <main className="room sawah-mobile">
        <section className="sawah-mobile-giliran" style={{ backgroundColor: warna.bg, color: warna.fg }}>
          <div><small>Giliran menanam</small><h1>Tim {NAMA_TIM[timGiliran]}</h1></div>
          {giliranSaya && sayaKapten && <span className="sawah-mobile-kapten">Kapten</span>}
        </section>
        <p className="sawah-mobile-petunjuk">{giliranSaya && sayaKapten ? 'Kamu kapten. Pilih satu petak bertanda tunas yang bersebelahan dengan sawah timmu.' : `Tunggu kapten Tim ${NAMA_TIM[timGiliran]} memilih petak.`}</p>
        <section className="sawah-mobile-papan">
          <div className="sawah-mobile-grid">
            {[...petakSawah].sort((a, b) => a.baris - b.baris || a.kolom - b.kolom).map((item) => {
              const tunas = adalahTunas(item);
              const lumbung = item.baris === 2 && item.kolom === 2;
              const pemilik = item.timPemilik ? WARNA_TIM[item.timPemilik] : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!giliranSaya || !sayaKapten || !tunas}
                  onClick={() => setPetakPilihan(item)}
                  className={`sawah-mobile-petak ${item.timPemilik ? 'dimiliki' : ''} ${tunas ? 'tunas' : ''} ${lumbung && !item.timPemilik ? 'lumbung' : ''} ${petakPilihan?.id === item.id ? 'dipilih' : ''}`}
                  style={pemilik ? { borderColor: pemilik.bg } : undefined}
                >
                  {lumbung && !item.timPemilik ? <><span className="sawah-mobile-lumbung">⌂</span><small>{item.nilai}</small></>
                    : item.timPemilik ? <><span className="sawah-mobile-lingkaran" style={{ backgroundColor: pemilik!.bg, color: pemilik!.fg }}>{item.timPemilik}</span><small>{item.nilai}</small></>
                    : <>{tunas && <span>🌱</span>}<small>{item.nilai}</small></>}
                </button>
              );
            })}
          </div>
        </section>
        <button
          type="button"
          className="sawah-mobile-tombol"
          disabled={!giliranSaya || !sayaKapten || !petakPilihan}
          onClick={() => petakPilihan && socketRef.current?.emit('sawah:pick', { baris: petakPilihan.baris, kolom: petakPilihan.kolom })}
        >
          {giliranSaya && sayaKapten ? (petakPilihan ? `Tanam di petak ${petakPilihan.nilai} poin` : 'Pilih petak dulu') : giliranSaya ? 'Tunggu kapten timmu' : `Giliran Tim ${NAMA_TIM[timGiliran]}`}
        </button>
      </main>
    );
  }

  if (sesiMasuk && soalArena && !hasilArena && soalArena.template === 'rebut_sawah') {
    const timSaya = beranda.siswa.tim || 'A';
    const timSoal = soalArena.timGiliran || timGiliran;
    const anggotaTim = timSaya === timSoal;
    const sayaKaptenDiskusi = !(soalArena.kaptenId || kaptenId) || Number(soalArena.kaptenId || kaptenId) === Number(beranda.siswa.id);
    const petak = petakSawah.find((item) => item.baris === soalArena.petakDipilih?.baris && item.kolom === soalArena.petakDipilih?.kolom);
    const suaraTerbanyak = Math.max(0, ...Object.values(suaraTim));
    return (
      <main className="room arena-soal sawah-diskusi">
        <div className="arena-soal-atas">
          <span>Tim {NAMA_TIM[timSoal]}{soalArena.petakDipilih ? ` · petak ${soalArena.petakDipilih.baris + 1}·${soalArena.petakDipilih.kolom + 1}` : ''}{petak ? ` · ${petak.nilai} poin` : ''}</span>
          <strong>{sisaDetikArena} dtk</strong>
        </div>
        {peringatanLayar > 0 && <p className="peringatan-layar">Kamu meninggalkan layar {peringatanLayar} kali. Guru sudah diberi tahu. Tetap di halaman ini sampai soal selesai.</p>}
        <section className="arena-soal-kartu"><h1>{soalArena.teks}</h1></section>
        {statusArena.tereliminasi && anggotaTim && <p className="sawah-diskusi-petunjuk"><strong>Kamu tereliminasi:</strong> tidak bisa vote, tapi tetap bisa diskusi. Timmu bisa menghidupkanmu saat jawaban tim benar.</p>}
        <p className="sawah-diskusi-petunjuk">{anggotaTim ? (soalArena.tipe === 'isian' ? 'Tulis jawaban timmu, lalu kapten mengirimnya.' : 'Pilih jawabanmu. Suara tim terlihat oleh semua anggota.') : `Tim ${NAMA_TIM[timSoal]} sedang berdiskusi. Tunggu giliran timmu.`}</p>
        {soalArena.tipe === 'isian' && (
          <input className="arena-isian" value={isianArena} onChange={(e) => setIsianArena(e.target.value)} placeholder="Tulis jawaban tim" disabled={!anggotaTim || Boolean(jawabanTimAkhir)} />
        )}
        <div className="sawah-diskusi-opsi">
          {soalArena.opsi.map((opsi, index) => {
            const suara = suaraTim[String(opsi.id)] || 0;
            const saran = suara > 0 && suara === suaraTerbanyak;
            return (
              <button
                key={opsi.id}
                type="button"
                disabled={!anggotaTim || Boolean(jawabanTimAkhir) || Boolean(statusArena.tereliminasi)}
                className={`warna-${index % 4} ${pilihanSuara === opsi.id || jawabanTimAkhir === opsi.id ? 'dipilih' : ''} ${saran && !jawabanTimAkhir ? 'saran' : ''}`}
                onClick={() => { setPilihanSuara(opsi.id); socketRef.current?.emit('sawah:vote', { opsiId: opsi.id }); }}
              >
                <span>{opsi.huruf}</span><strong>{opsi.teks}</strong><small>{suara} suara</small>
              </button>
            );
          })}
        </div>
        <section className="sawah-diskusi-catatan">
          <p>{jawabanTimAkhir ? 'Jawaban akhir tim terkirim. Tunggu guru membuka kunci jawaban.' : 'Kapten mengirim jawaban akhir tim. Jawaban dengan suara terbanyak ditandai sebagai saran.'}</p>
        </section>
        {anggotaTim && sayaKaptenDiskusi && !jawabanTimAkhir && (
          <button type="button" className="sawah-diskusi-kirim" disabled={soalArena.tipe === 'isian' ? !isianArena.trim() : !pilihanSuara} onClick={() => socketRef.current?.emit('sawah:final', soalArena.tipe === 'isian' ? { isian: isianArena.trim() } : { opsiId: pilihanSuara })}>
            Kirim jawaban tim (kapten)
          </button>
        )}
      </main>
    );
  }

  if (sesiMasuk && soalArena && hasilArena) {
    const benar = Boolean(hasilArena.benar);
    return (
      <main className="room arena-hasil-layar">
        <div className="arena-hasil-atas"><span>Soal {soalArena.nomor} / {soalArena.totalSoal}</span></div>
        <section className={`arena-hasil-kartu ${benar ? 'benar' : 'salah'}`}>
          <div className="arena-hasil-ikon">{benar ? '✓' : '✕'}</div>
          <h1>{benar ? 'Benar!' : hasilArena.terjawab === false ? 'Belum menjawab' : 'Belum tepat'}</h1>
          <p>{benar ? `+${hasilArena.poin || 0} poin` : '+0 poin'}{hasilArena.waktuDetik ? ` · menjawab dalam ${hasilArena.waktuDetik} detik` : ''}</p>
          {!benar && hasilArena.kunciTeks && <p className="arena-hasil-kunci">Jawaban yang benar: {hasilArena.kunci ? `${hasilArena.kunci}. ` : ''}{hasilArena.kunciTeks}</p>}
        </section>
        <section className="arena-hasil-angka">
          <article><small>Peringkat</small><strong>{hasilArena.peringkat ? `#${hasilArena.peringkat}` : '-'}</strong></article>
          <article><small>Total poin</small><strong className="oranye">{hasilArena.totalPoin ?? 0}</strong></article>
        </section>
        {hasilArena.pembahasan && (
          <section className="arena-hasil-bahas"><small>Pembahasan</small><p>{hasilArena.pembahasan}</p></section>
        )}
        {pesanHidup && <section className="arena-pilihan-hidupkan"><strong>{pesanHidup}</strong></section>}
        {hasilArena.batasSalah ? <p className="arena-hasil-tunggu">Salah {hasilArena.jumlahSalah || 0} dari {hasilArena.batasSalah} batas eliminasi.</p> : null}
        {pilihanHidupkan && Number(pilihanHidupkan.kaptenId) === Number(beranda.siswa.id) ? (
          <section className="arena-pilihan-hidupkan">
            <strong>Timmu benar. Pilih hadiah:</strong>
            <button type="button" onClick={() => socketRef.current?.emit('sawah:pilih-hadiah', {})}>Poin petak penuh {pilihanHidupkan.nilaiPetak}</button>
            {pilihanHidupkan.teman.map((teman) => (
              <button key={teman.siswaId} type="button" onClick={() => socketRef.current?.emit('sawah:pilih-hadiah', { hidupkanSiswaId: teman.siswaId })}>
                Hidupkan {teman.nama}, poin petak separuh {Math.ceil(pilihanHidupkan.nilaiPetak / 2)}
              </button>
            ))}
          </section>
        ) : pilihanHidupkan ? (
          <p className="arena-hasil-tunggu">Kapten tim sedang memilih: poin penuh atau hidupkan teman.</p>
        ) : null}
        {hasilArena.tereliminasi ? (
          <section className="arena-tereliminasi">
            <strong>Kamu tereliminasi.</strong>
            {soalArena.template === 'rebut_sawah'
              ? <p>Kamu tidak bisa vote, tapi tetap bisa diskusi. Timmu bisa menghidupkanmu saat jawaban tim benar.</p>
              : hasilArena.sudahTebus
                ? <p>Tebusan sudah dipakai. Kamu nonton sampai permainan selesai.</p>
                : (hasilArena.totalPoin || 0) >= (hasilArena.biayaTebus || 1000)
                  ? <button type="button" onClick={() => socketRef.current?.emit('arena:tebus')}>Tebus nyawa {hasilArena.biayaTebus || 1000} poin</button>
                  : <p>Poinmu belum cukup untuk tebus {hasilArena.biayaTebus || 1000} poin. Kamu nonton sampai selesai.</p>}
          </section>
        ) : null}
        {papanSementara.length > 0 && (
          <section className="arena-papan">
            <h2>Peringkat sementara</h2>
            {papanSementara.map((item, index) => (
              <div key={item.siswaId} className={Number(item.siswaId) === Number(beranda.siswa.id) ? 'saya' : ''}>
                <span>{index + 1}</span><strong>{item.nama}</strong><b>{item.poin || 0} poin</b>
              </div>
            ))}
          </section>
        )}
        {hitungBerikutnya !== null ? <p className="arena-hasil-tunggu hitung-berikutnya">Soal berikutnya dalam {hitungBerikutnya} detik</p> : <p className="arena-hasil-tunggu">Soal berikutnya muncul saat guru melanjutkan di smartboard.</p>}
      </main>
    );
  }

  if (sesiMasuk && soalArena) {
    const persenWaktu = soalArena.durasiDetik > 0 ? Math.max(0, Math.min(100, (sisaDetikArena / soalArena.durasiDetik) * 100)) : 0;
    return (
      <main className="room arena-soal">
        <div className="arena-soal-atas"><span>Soal {soalArena.nomor} / {soalArena.totalSoal}</span><span>{namaPanggilan || beranda.siswa.nama.split(' ')[0]} · <strong>{poinArena} poin</strong></span></div>
        <div className="arena-waktu"><i style={{ width: `${persenWaktu}%` }} /></div>
        <section className="arena-soal-kartu">
          <h1>{soalArena.teks}</h1>
          <small>Lihat juga di smartboard · sisa {sisaDetikArena} detik</small>
        </section>
        {statusArena.tereliminasi ? (
          <section className="arena-tereliminasi">
            <strong>Kamu tereliminasi, nonton saja.</strong>
            {statusArena.sudahTebus
              ? <p>Tebusan sudah dipakai.</p>
              : poinArena >= (statusArena.biayaTebus || 1000)
                ? <button type="button" onClick={() => socketRef.current?.emit('arena:tebus')}>Tebus nyawa {statusArena.biayaTebus || 1000} poin</button>
                : <p>Poinmu {poinArena}, belum cukup untuk tebus {statusArena.biayaTebus || 1000} poin.</p>}
          </section>
        ) : soalArena.opsi.length > 0 ? (
          <div className="arena-opsi-grid">
            {soalArena.opsi.map((opsi, index) => (
              <button key={opsi.id} type="button" disabled={jawabanTerkirim} className={`warna-${index % 4} ${pilihanArena === opsi.id ? 'dipilih' : jawabanTerkirim ? 'redup' : ''}`} onClick={() => kirimJawabanArena(opsi.id)}>
                <span>{opsi.huruf}</span><strong>{opsi.teks}</strong>
              </button>
            ))}
          </div>
        ) : (
          <>
            <input className="arena-isian" value={isianArena} onChange={(e) => setIsianArena(e.target.value)} placeholder="Tulis jawabanmu" disabled={jawabanTerkirim} />
            {!jawabanTerkirim && <button className="room-masuk arena-kirim" type="button" onClick={() => kirimJawabanArena()} disabled={!isianArena.trim()}>Kirim jawaban</button>}
          </>
        )}
        {jawabanTerkirim ? (
          <p className="arena-soal-catatan terkunci">{pilihanArena ? `Jawaban ${soalArena.opsi.find((opsi) => opsi.id === pilihanArena)?.huruf || ''} terkunci. Tunggu jawaban dibuka.` : 'Jawaban terkunci. Tunggu jawaban dibuka.'}</p>
        ) : soalArena.opsi.length > 0 ? (
          <p className="arena-soal-catatan">Ketuk satu jawaban. Jawaban tercepat yang benar dapat poin lebih besar.</p>
        ) : null}
      </main>
    );
  }

  if (sesiMasuk) {
    const namaTemplate = sesiMasuk.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash';
    const kodeTampil = String(sesiMasuk.kodeRoom).replace(/(\d{3})(\d{3})/, '$1 $2');
    return (
      <main className="room ruang-tunggu">
        <div className="tunggu-centang">✓</div>
        <h1>Kamu sudah masuk!</h1>
        <p>Halo {namaPanggilan || beranda.siswa.nama.split(' ')[0]}, tunggu guru memulai permainan di smartboard.</p>
        <section className="tunggu-kartu">
          <small>{namaTemplate}</small>
          <strong>{sesiMasuk.nama}</strong>
          <span>{sesiMasuk.mapel} · {sesiMasuk.judulKuis}</span>
          <b>Kode room {kodeTampil}</b>
        </section>
        <div className="tunggu-status"><i /> Menunggu guru memulai</div>
        <section className="tunggu-room">
          <div className="tunggu-room-kepala">
            <strong>Sudah di room</strong>
            <span>{pesertaTunggu.length} siswa</span>
          </div>
          <div className="tunggu-peserta">
            {pesertaTunggu.length === 0 ? <p className="tunggu-sepi">Baru kamu di sini. Ajak temanmu masuk pakai kode room di atas.</p> : pesertaTunggu.map((item, index) => (
              <div key={item.siswaId} className="tunggu-orang" style={{ animationDelay: `${(index % 6) * 0.35}s` }}>
                <span className={`tunggu-avatar warna-${index % 4}`}>{item.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase()}</span>
                <small>{item.nama.split(' ')[0]}{Number(item.siswaId) === Number(beranda.siswa.id) ? ' (kamu)' : ''}</small>
              </div>
            ))}
          </div>
          <div className="tunggu-emot">
            {['👋', '🔥', '😂', '👍', '🎉', '😱', '💪', '❤️'].map((emot) => (
              <button key={emot} type="button" aria-label={`Kirim emot ${emot}`} onClick={() => socketRef.current?.emit('room:emot', { emot })}>{emot}</button>
            ))}
          </div>
        </section>
        <div className="tunggu-kabar" aria-live="polite">
          {kabarTunggu.map((item) => <div key={item.id}>{item.teks}</div>)}
        </div>
        <div className="tunggu-terbang" aria-hidden="true">
          {emotTerbang.map((item) => (
            <span key={item.id} style={{ left: `${item.kiri}%` }}>{item.emot}<small>{item.nama.split(' ')[0]}</small></span>
          ))}
        </div>
        <p className="tunggu-catatan">Soal akan tampil di HP ini setelah permainan dimulai. Tetap buka halaman ini sampai guru memulai. Meninggalkan layar saat soal jalan akan tercatat dan guru diberi tahu.</p>
        <button className="room-masuk tunggu-layar-penuh" type="button" onClick={() => { document.documentElement.requestFullscreen?.().catch(() => {}); }}>Masuk layar penuh</button>
        <button className="room-masuk tunggu-kembali" type="button" onClick={() => { setSesiMasuk(null); localStorage.removeItem('gameedu-sesi-masuk'); }}>Kembali ke dashboard</button>
      </main>
    );
  }

  if (halamanRoom) {
    const kodeTampil = kodeRoom.length > 3 ? `${kodeRoom.slice(0, 3)} ${kodeRoom.slice(3)}` : kodeRoom;
    return (
      <main className={`room${pindaiQr ? ' kamera-terbuka' : ''}`}>
        <button className="room-kembali" type="button" onClick={() => { localStorage.removeItem('gameedu-halaman-room'); setHalamanRoom(false); }}>← Kembali</button>
        <div className="room-logo-wrap"><Logo /></div>
        <h1>GameEdu Arena</h1>
        <p>Masukkan kode yang tampil di smartboard kelas.</p>
        <form onSubmit={masukArena}>
          <label>Kode room
            <input className="room-kode" value={kodeTampil} onChange={(e) => { const kode = e.target.value.replace(/\D/g, '').slice(0, 6); setKodeRoom(kode); localStorage.setItem('gameedu-halaman-room', kode); }} inputMode="numeric" placeholder="482 913" required />
          </label>
          <label>Nama panggilan
            <input value={namaPanggilan} onChange={(e) => { setNamaPanggilan(e.target.value); localStorage.setItem('gameedu-nama-panggilan', e.target.value); }} placeholder="Contoh: Rara" maxLength={30} required />
          </label>
          {pindaiQr && (
            <div className="room-kamera">
              <button className="room-berhenti" type="button" onClick={() => { batalPindaiRef.current = true; }}>Berhenti memindai</button>
              <video ref={videoPindaiRef} playsInline muted style={{ touchAction: 'none' }} onTouchStart={cubitMulai} onTouchMove={cubitGeser} onTouchEnd={cubitSelesai} />
              {zoomKamera && <p className="room-zoom-petunjuk">Cubit dua jari di kamera untuk memperbesar · {zoomKamera.nilai.toFixed(1)}x</p>}
            </div>
          )}
          <button className="room-qr" type="button" onClick={mulaiPindaiQr} disabled={pindaiQr}><span>▦</span>{pindaiQr ? 'Memindai QR...' : 'Pindai QR di smartboard'}</button>
          {pesanRoom && <div className="room-pesan">{pesanRoom}</div>}
          <button className="room-masuk" type="submit" disabled={prosesRoom}>{prosesRoom ? 'Masuk...' : 'Masuk arena'}</button>
        </form>
      </main>
    );
  }

  const namaDepan = beranda.siswa.nama.split(' ')[0];
  const inisial = beranda.siswa.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();

  return (
    <main className="mobile">
      {tab === 'beranda' && <header className="profil-atas">
        {beranda.siswa.fotoProfil ? <img className="avatar foto" src={beranda.siswa.fotoProfil} alt="" /> : <div className="avatar">{inisial}</div>}
        <div><small>{beranda.siswa.kelas}</small><h1>Hai, {namaPanggilan || namaDepan}</h1></div>
        <button className="notif" type="button" aria-label="Notifikasi" onClick={() => setTampilNotif(!tampilNotif)}>♢{sesiAktif && <i />}</button>
      </header>}

      {tab === 'beranda' && tampilNotif && (
        <section className="panel notif-panel">
          <strong>Notifikasi</strong>
          <div className="notif-daftar">
            {beranda.sesiBerlangsung.length > 0 ? beranda.sesiBerlangsung.map((sesi) => (
              <button key={sesi.id} type="button" className="notif-item" onClick={() => { setTampilNotif(false); bukaRoom(sesi.kodeRoom); }}>
                <strong>{sesi.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash'} {sesi.mapel}</strong>
                <small>Kode room {sesi.kodeRoom} · {sesi.status === 'berlangsung' ? 'Sedang berlangsung' : 'Sesi berikutnya'}</small>
              </button>
            )) : <p>Belum ada pemberitahuan baru.</p>}
          </div>
        </section>
      )}
      {tab === 'beranda' && <>
        <section className="sesi-aktif">
          <p><i /> {sesiAktif?.status === 'berlangsung' ? 'Sedang berlangsung di kelasmu' : 'Sesi berikutnya di kelasmu'}</p>
          {sesiAktif ? <>
            <h2>{sesiAktif.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash'}<br />{sesiAktif.mapel} · {sesiAktif.judulKuis}</h2>
            <small>Kode room {sesiAktif.kodeRoom}</small>
            <button type="button" onClick={() => bukaRoom(sesiAktif.kodeRoom)}>Gabung sekarang <span>→</span></button>
          </> : <><h2>Belum ada sesi aktif</h2><small>Guru belum membuka permainan untuk kelasmu.</small></>}
        </section>

        <button className="kode-room" type="button" onClick={() => bukaRoom()}>
          <span className="ikon-kode">▦</span>
          <span className="kode-room-teks"><strong>Punya kode room?</strong><small>Ketik kode atau pindai QR di smartboard</small></span>
          <span className="kode-room-panah">→</span>
        </button>
        {pesan && <div className="pesan">{pesan}</div>}

        <section className="statistik">
          <article><small>Poin sesi</small><strong>{beranda.statistik.poinSesi}</strong><i className="oranye" /><span>{beranda.statistik.totalLatihan} latihan selesai</span></article>
          <article><small>Peringkat kelas</small><strong>#{saya?.peringkat || '-'}</strong><i className="tosca" /><span>dari {peringkat.length} siswa</span></article>
          <article><small>Akurasi</small><strong>{beranda.statistik.akurasiPersen}%</strong><i className="biru" /><span>rata-rata skor {beranda.statistik.rataRataSkor}</span></article>
        </section>

        <div className="judul-bagian"><h2>Latihan mandiri</h2><button type="button" onClick={() => setTab('latihan')}>Semua</button></div>
        <section className="daftar-latihan">{latihan.slice(0, 2).map((item, index) => (
          <article key={item.id}>
            <span className={index % 2 ? 'bab tosca' : 'bab oranye'}>{item.bab || 'Kuis'}</span>
            <div><strong>{item.judul}</strong><small>{item.mapel} · {item.jumlahSoal} soal · {item.skorTerakhir === null ? 'baru' : `skor terakhir ${item.skorTerakhir}`}</small></div>
            <button type="button" disabled={item.jumlahSoal === 0} onClick={() => mulaiLatihan(item)}>{item.jumlahSoal === 0 ? 'Belum ada soal' : 'Main'}</button>
          </article>
        ))}{latihan.length === 0 && <p className="kosong">Belum ada latihan yang siap.</p>}</section>
      </>}

      {tab === 'latihan' && (() => {
        const daftarMapel = ['Semua', ...Array.from(new Set(latihan.map((item) => item.mapel).filter(Boolean)))];
        const daftarTampil = filterMapel === 'Semua' ? latihan : latihan.filter((item) => item.mapel === filterMapel);
        const lanjut = latihan.find((item) => (item.progresTerjawab || 0) > 0 && (item.progresTerjawab || 0) < item.jumlahSoal);
        const labelBab = (item: Latihan) => {
          const bab = String(item.bab || '').trim();
          const angka = bab.match(/\d+/)?.[0];
          if (angka) return `B${angka}`;
          return item.mapel.slice(0, 3).toUpperCase();
        };
        const badge = (item: Latihan) => {
          if ((item.progresTerjawab || 0) > 0 && (item.progresTerjawab || 0) < item.jumlahSoal) return 'Sedang dikerjakan';
          if (item.skorTerakhir !== null) return 'Selesai';
          if (!item.progresTerjawab && item.skorTerakhir === null) return 'Baru';
          return item.kesulitan || 'Baru';
        };
        return (
          <section className="latihan-halaman">
            <h1>Latihan</h1>
            <p>Belajar mandiri tanpa batas waktu. Nilainya tidak masuk rapor.</p>
            <div className="filter-mapel">
              {daftarMapel.map((mapel) => (
                <button key={mapel} type="button" className={filterMapel === mapel ? 'aktif' : ''} onClick={() => setFilterMapel(mapel)}>{mapel}</button>
              ))}
            </div>
            {lanjut && (
              <section className="lanjut-latihan">
                <small>Lanjutkan latihan terakhir</small>
                <h2>{lanjut.judul}{lanjut.bab && !lanjut.judul.toLowerCase().includes(String(lanjut.bab).toLowerCase().replace(/^bab\s*/i, '')) ? ` · Bab ${String(lanjut.bab).replace(/^Bab\s*/i, '')}` : ''}</h2>
                <div className="lanjut-progres"><i style={{ width: `${((lanjut.progresTerjawab || 0) / Math.max(1, lanjut.jumlahSoal)) * 100}%` }} /><span>{lanjut.progresTerjawab}/{lanjut.jumlahSoal}</span></div>
                <button type="button" disabled={prosesLatihan} onClick={() => mulaiLatihan(lanjut)}>Lanjutkan</button>
              </section>
            )}
            <h2 className="semua-latihan">Semua latihan</h2>
            <div className="daftar-latihan-baru">
              {daftarTampil.map((item, index) => (
                <button key={item.id} type="button" disabled={prosesLatihan} onClick={() => mulaiLatihan(item)}>
                  <span className={`bab-baru warna-${index % 4}`}>{labelBab(item)}</span>
                  <span className="latihan-info">
                    <strong>{item.judul}</strong>
                    <small>{item.mapel} · {item.jumlahSoal} soal{item.skorTerakhir !== null ? ` · nilai terbaik ${item.skorTerakhir}` : item.bloomAwal ? ` · ${item.bloomAwal}${item.bloomAkhir && item.bloomAkhir !== item.bloomAwal ? `-${item.bloomAkhir}` : ''}` : ''}</small>
                  </span>
                  <span className={`badge-latihan ${badge(item) === 'Selesai' ? 'selesai' : badge(item) === 'Baru' ? 'baru' : 'sedang'}`}>{badge(item)}</span>
                </button>
              ))}
              {daftarTampil.length === 0 && <p className="kosong">Belum ada latihan untuk mata pelajaran ini.</p>}
            </div>
          </section>
        );
      })()}
      {tab === 'peringkat' && (() => {
        const inisialNama = (nama: string) => nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();
        const warnaAvatar = ['tosca', 'oranye', 'ungu', 'pink'];
        const podium = [peringkat[1], peringkat[0], peringkat[2]].filter(Boolean);
        const sisaPeringkat = peringkat.slice(3);
        const poinNaik = saya && saya.peringkat > 1 ? Math.max(0, (peringkat[saya.peringkat - 2]?.totalPoin ?? saya.totalPoin) - saya.totalPoin + 1) : 0;
        return (
          <section className="peringkat-layar">
            <div className="peringkat-judul"><h2>Peringkat</h2><span>{beranda.siswa.kelas}</span></div>
            <div className="peringkat-mode">
              <button type="button" className={modePeringkat === 'siswa' ? 'aktif' : ''} onClick={() => setModePeringkat('siswa')}>Siswa</button>
              <button type="button" className={modePeringkat === 'tim' ? 'aktif' : ''} onClick={() => setModePeringkat('tim')}>Tim</button>
            </div>
            <div className="peringkat-periode">
              <button type="button" className={periodePeringkat === 'minggu' ? 'aktif' : ''} onClick={() => setPeriodePeringkat('minggu')}>Minggu ini</button>
              <button type="button" className={periodePeringkat === 'bulan' ? 'aktif' : ''} onClick={() => setPeriodePeringkat('bulan')}>Bulan ini</button>
            </div>
            {modePeringkat === 'siswa' ? (
              <>
                {podium.length > 0 && (
                  <div className="podium">
                    {podium.map((item) => (
                      <div key={item.id} className={`podium-item juara-${item.peringkat}`}>
                        <div className={`podium-avatar ${warnaAvatar[(item.peringkat - 1) % 4]} ${item.adalahSaya ? 'saya' : ''}`}>{inisialNama(item.nama)}</div>
                        <strong>{item.nama.split(' ')[0]}{item.adalahSaya ? ' (kamu)' : ''}</strong>
                        <small>{item.totalPoin} poin</small>
                        <div className="podium-blok">{item.peringkat}</div>
                      </div>
                    ))}
                  </div>
                )}
                <div className="peringkat-daftar">
                  {sisaPeringkat.map((item) => (
                    <article key={item.id} className={item.adalahSaya ? 'saya' : ''}>
                      <span className="peringkat-nomor">{item.peringkat}</span>
                      <span className="peringkat-inisial">{inisialNama(item.nama)}</span>
                      <strong>{item.nama}{item.adalahSaya ? ' (kamu)' : ''}</strong>
                      <b>{item.totalPoin}</b>
                    </article>
                  ))}
                </div>
                {saya && (
                  <div className="peringkat-saya">
                    <strong>#{saya.peringkat}</strong>
                    <span>{saya.peringkat === 1 ? 'Kamu peringkat 1. Pertahankan!' : `Kamu · ${poinNaik} poin lagi untuk naik ke #${saya.peringkat - 1}`}</span>
                    <b>{saya.totalPoin}</b>
                  </div>
                )}
              </>
            ) : (
              <div className="peringkat-daftar">
                {peringkatTim.map((item) => (
                  <article key={item.tim} className={`peringkat-tim ${item.adalahTimSaya ? 'saya' : ''}`}>
                    <div className="peringkat-tim-atas">
                      <span className="peringkat-nomor">{item.peringkat}</span>
                      <span className={`peringkat-inisial tim-${item.tim.toLowerCase()}`}>{item.tim}</span>
                      <strong>Tim {item.namaTim}{item.adalahTimSaya ? ' (tim kamu)' : ''}</strong>
                      <b>{item.totalPoin}</b>
                    </div>
                    <div className="peringkat-tim-garis"><i className={`tim-${item.tim.toLowerCase()}`} style={{ width: `${peringkatTim[0]?.totalPoin > 0 ? Math.round((item.totalPoin / peringkatTim[0].totalPoin) * 100) : 0}%` }} /></div>
                    <small>{item.jumlahSiswa} anggota{item.menangSesi ? ` · menang ${item.menangSesi} sesi` : ''}</small>
                  </article>
                ))}
                {(() => {
                  const timSaya = peringkatTim.find((item) => item.adalahTimSaya);
                  if (!timSaya) return null;
                  const poinNaikTim = timSaya.peringkat > 1 ? Math.max(0, (peringkatTim[timSaya.peringkat - 2]?.totalPoin ?? timSaya.totalPoin) - timSaya.totalPoin + 1) : 0;
                  return (
                    <div className="peringkat-saya">
                      <strong>#{timSaya.peringkat}</strong>
                      <span>{timSaya.peringkat === 1 ? `Tim ${timSaya.namaTim} peringkat 1!` : `Tim ${timSaya.namaTim} · ${poinNaikTim} poin lagi untuk naik ke #${timSaya.peringkat - 1}`}</span>
                      <b>{timSaya.totalPoin}</b>
                    </div>
                  );
                })()}
              </div>
            )}
          </section>
        );
      })()}
      {tab === 'profil' && (
        <section className="panel profil">
          {beranda.siswa.fotoProfil
            ? <img className="avatar besar foto" src={beranda.siswa.fotoProfil} alt="" />
            : <div className="avatar besar">{inisial}</div>}
          <label className="profil-ganti-foto">
            Ganti foto
            <input type="file" accept="image/png,image/jpeg,image/webp" onChange={gantiFoto} hidden />
          </label>
          {pesanFoto && <p className="profil-pesan-foto">{pesanFoto}</p>}
          <h2>{beranda.siswa.nama}</h2>
          <p className="profil-sub">{beranda.siswa.kelas} · NIS {beranda.siswa.nis} · Tim {NAMA_TIM[beranda.siswa.tim] || beranda.siswa.tim}</p>
          <div className="profil-statistik">
            <div><b>{beranda.statistik.poinSesi}</b><small>Poin sesi</small></div>
            <div><b>{beranda.statistik.akurasiPersen}%</b><small>Akurasi</small></div>
            <div><b>{beranda.statistik.totalLatihan}</b><small>Latihan selesai</small></div>
            <div><b>{beranda.statistik.rataRataSkor}</b><small>Rata-rata skor</small></div>
          </div>
          <label className="profil-panggilan">
            <span>Nama panggilan di arena</span>
            <input value={namaPanggilan} onChange={(e) => { setNamaPanggilan(e.target.value); localStorage.setItem('gameedu-nama-panggilan', e.target.value); }} placeholder={namaDepan} maxLength={30} />
          </label>
          <button type="button" className="profil-pasang" onClick={pasangAplikasi}>Pasang aplikasi GameEdu</button>
          {petunjukPasang && <p className="petunjuk-pasang">Ketuk menu titik tiga di kanan atas Chrome, lalu pilih Pasang aplikasi atau Tambahkan ke layar utama.</p>}
          <button type="button" className="profil-keluar" onClick={() => { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem('gameedu-sesi-masuk'); setSesiMasuk(null); setToken(''); setBeranda(null); }}>Keluar</button>
        </section>
      )}
      {pesan && tab !== 'beranda' && <div className="pesan">{pesan}</div>}

      {tampilPopupPasang && acaraPasang && (
        <div className="popup-pasang" role="dialog" aria-label="Pasang aplikasi GameEdu">
          <img src="/icon-192.png" alt="" />
          <div>
            <strong>Pasang GameEdu</strong>
            <small>Buka lebih cepat dari layar utama HP</small>
          </div>
          <button type="button" className="popup-pasang-utama" onClick={async () => { setTampilPopupPasang(false); await pasangAplikasi(); }}>Pasang</button>
          <button type="button" className="popup-pasang-tutup" aria-label="Tutup" onClick={() => { localStorage.setItem('gameedu-popup-pasang-ditutup', '1'); setTampilPopupPasang(false); }}>×</button>
        </div>
      )}

      <nav className="bawah">
        {([
          ['beranda', 'Beranda', <path key="i" d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1Z" />],
          ['latihan', 'Latihan', <path key="i" d="M6 3.5h9L19 7v13.5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-16a1 1 0 0 1 1-1Zm8.5 0V7H19M8.5 12h7M8.5 16h7" />],
          ['peringkat', 'Peringkat', <path key="i" d="M7 4h10v5a5 5 0 0 1-10 0V4ZM7 5.5H4.5a2.5 2.5 0 0 0 2.6 4.4M17 5.5h2.5a2.5 2.5 0 0 1-2.6 4.4M12 14v3.5M8.5 21h7M10 17.5h4l.7 3.5H9.3Z" />],
          ['profil', 'Profil', <path key="i" d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm-7.5 9a7.5 7.5 0 0 1 15 0" />],
        ] as const).map(([key, label, ikon]) => (
          <button key={key} type="button" className={tab === key ? 'aktif' : ''} onClick={() => setTab(key)}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ikon}</svg>
            {label}
          </button>
        ))}
      </nav>
    </main>
  );
}
