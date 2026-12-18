import { FormEvent, useEffect, useMemo, useState } from 'react';
import './styles.css';

const API = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
const TOKEN_KEY = 'dolan-token-siswa';

type Siswa = { id: number; nama: string; nis: string; kelas: string; tim: string };
type Sesi = { id: number; nama: string; template: string; kodeRoom: string; status: string; judulKuis: string; mapel: string };
type Latihan = { id: number; judul: string; mapel: string; bab?: string; jumlahSoal: number; skorTerakhir: number | null };
type Peringkat = { peringkat: number; id: number; nama: string; totalPoin: number; adalahSaya: boolean };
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

function Splash() {
  return (
    <main className="splash">
      <span className="kotak kanan" /><span className="kotak kiri" />
      <Logo />
      <h1>DOLAN</h1>
      <p>Digital Olah Logika<br />Ajar Nusantara</p>
      <span className="slogan">Main sambil mikir</span>
      <div className="loading"><i /></div>
      <div className="unuha">Logo<br />UNUHA</div>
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
  const [tab, setTab] = useState<'beranda' | 'latihan' | 'peringkat' | 'profil'>('beranda');
  const [error, setError] = useState('');
  const [kodeKelas, setKodeKelas] = useState('');
  const [nis, setNis] = useState('');
  const [kodeRoom, setKodeRoom] = useState('');
  const [pesan, setPesan] = useState('');

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 1800);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!token) return;
    Promise.all([
      api<Beranda>('/mobile/beranda', token),
      api<Latihan[]>('/mobile/latihan', token),
      api<{ peringkatSiswa: Peringkat[] }>('/mobile/peringkat?periode=minggu', token),
    ]).then(([dataBeranda, dataLatihan, dataPeringkat]) => {
      setBeranda(dataBeranda);
      setLatihan(dataLatihan);
      setPeringkat(dataPeringkat.peringkatSiswa);
      setError('');
    }).catch((err: Error) => {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      setError(err.message);
    });
  }, [token]);

  const saya = useMemo(() => peringkat.find((item) => item.adalahSaya), [peringkat]);
  const sesiAktif = beranda?.sesiBerlangsung.find((item) => item.status === 'berlangsung') || beranda?.sesiBerlangsung[0];

  async function masuk(event: FormEvent) {
    event.preventDefault();
    setError('');
    try {
      const data = await api<{ token: string }>('/mobile/masuk', undefined, {
        method: 'POST',
        body: JSON.stringify({ kodeKelas, nis }),
      });
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal masuk');
    }
  }

  async function gabung(kode = kodeRoom) {
    if (!kode.trim()) return;
    try {
      const data = await api<{ sesi: Sesi }>('/mobile/sesi/gabung', token, {
        method: 'POST',
        body: JSON.stringify({ kodeRoom: kode.trim() }),
      });
      setPesan(`Berhasil bergabung ke ${data.sesi.nama}. Tunggu guru memulai permainan.`);
      setKodeRoom('');
    } catch (err) {
      setPesan(err instanceof Error ? err.message : 'Gagal bergabung');
    }
  }

  if (loading) return <Splash />;

  if (!token || !beranda) {
    return (
      <main className="login">
        <Logo />
        <h1>DOLAN</h1>
        <p>Masuk sebagai siswa</p>
        <form onSubmit={masuk}>
          <label>Kode kelas<input value={kodeKelas} onChange={(e) => setKodeKelas(e.target.value.toUpperCase())} placeholder="Contoh: KLS-7Q2" required /></label>
          <label>NIS<input value={nis} onChange={(e) => setNis(e.target.value)} inputMode="numeric" placeholder="Nomor induk siswa" required /></label>
          {error && <div className="error">{error}</div>}
          <button type="submit">Masuk</button>
        </form>
        <small>Main sambil mikir</small>
      </main>
    );
  }

  const namaDepan = beranda.siswa.nama.split(' ')[0];
  const inisial = beranda.siswa.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();

  return (
    <main className="mobile">
      <header className="profil-atas">
        <div className="avatar">{inisial}</div>
        <div><small>{beranda.siswa.kelas}</small><h1>Hai, {namaDepan}</h1></div>
        <button className="notif" type="button" aria-label="Notifikasi">♢<i /></button>
      </header>

      {tab === 'beranda' && <>
        <section className="sesi-aktif">
          <p><i /> {sesiAktif?.status === 'berlangsung' ? 'Sedang berlangsung di kelasmu' : 'Sesi berikutnya di kelasmu'}</p>
          {sesiAktif ? <>
            <h2>{sesiAktif.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash'}<br />{sesiAktif.mapel} · {sesiAktif.judulKuis}</h2>
            <small>Kode room {sesiAktif.kodeRoom}</small>
            <button type="button" onClick={() => gabung(sesiAktif.kodeRoom)}>Gabung sekarang <span>→</span></button>
          </> : <><h2>Belum ada sesi aktif</h2><small>Guru belum membuka permainan untuk kelasmu.</small></>}
        </section>

        <form className="kode-room" onSubmit={(event) => { event.preventDefault(); gabung(); }}>
          <span className="ikon-kode">▦</span>
          <label><strong>Punya kode room?</strong><small>Ketik kode yang tampil di smartboard</small>
            <input value={kodeRoom} onChange={(e) => setKodeRoom(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" placeholder="123456" />
          </label>
          <button type="submit" aria-label="Gabung dengan kode room">→</button>
        </form>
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
            <button type="button" onClick={() => setPesan('Halaman mengerjakan latihan dibuat berikutnya.')}>Main</button>
          </article>
        ))}{latihan.length === 0 && <p className="kosong">Belum ada latihan yang siap.</p>}</section>
      </>}

      {tab === 'latihan' && <section className="panel"><h2>Latihan mandiri</h2>{latihan.map((item) => <article key={item.id}><div><strong>{item.judul}</strong><small>{item.mapel} · {item.jumlahSoal} soal</small></div><button type="button" onClick={() => setPesan('Halaman mengerjakan latihan dibuat berikutnya.')}>Main</button></article>)}</section>}
      {tab === 'peringkat' && <section className="panel"><h2>Peringkat kelas</h2>{peringkat.map((item) => <article key={item.id} className={item.adalahSaya ? 'saya' : ''}><span>#{item.peringkat}</span><strong>{item.nama}</strong><b>{item.totalPoin} poin</b></article>)}</section>}
      {tab === 'profil' && <section className="panel profil"><div className="avatar besar">{inisial}</div><h2>{beranda.siswa.nama}</h2><p>{beranda.siswa.kelas} · NIS {beranda.siswa.nis}</p><button type="button" onClick={() => { localStorage.removeItem(TOKEN_KEY); setToken(''); setBeranda(null); }}>Keluar</button></section>}
      {pesan && tab !== 'beranda' && <div className="pesan">{pesan}</div>}

      <nav className="bawah">
        {([['beranda', '⌂', 'Beranda'], ['latihan', '☰', 'Latihan'], ['peringkat', '♛', 'Peringkat'], ['profil', '○', 'Profil']] as const).map(([key, ikon, label]) => (
          <button key={key} type="button" className={tab === key ? 'aktif' : ''} onClick={() => setTab(key)}><span>{ikon}</span>{label}</button>
        ))}
      </nav>
    </main>
  );
}
