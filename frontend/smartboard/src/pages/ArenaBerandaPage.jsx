import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ambilSesiArena, keluarSmartboard } from '../services/api.js';
import LogoGameEdu from '../components/LogoGameEdu.jsx';
import '../styles/arena-beranda.css';

function namaTemplate(item) {
  return item.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash';
}
function singkatanTemplate(item) {
  return item.template === 'rebut_sawah' ? 'RS' : 'SC';
}
function ruteTemplate(item) {
  return item.template === 'rebut_sawah' ? `/sawah/${item.kodeRoom}` : `/speed/${item.kodeRoom}`;
}
function labelWaktu(item) {
  const nilai = item.selesaiAt || item.mulaiAt || item.jadwal;
  if (!nilai) return '';
  const tanggal = new Date(nilai);
  const hariIni = new Date();
  const kemarin = new Date(); kemarin.setDate(hariIni.getDate() - 1);
  if (tanggal.toDateString() === hariIni.toDateString()) return 'Hari ini';
  if (tanggal.toDateString() === kemarin.toDateString()) return 'Kemarin';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(tanggal);
}

export default function ArenaBerandaPage() {
  const navigate = useNavigate();
  const [sesi, setSesi] = useState([]);
  const [kelasAktifId, setKelasAktifId] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true); setError('');
    try {
      const data = await ambilSesiArena();
      setSesi(data);
      const aktif = data.find((item) => item.status !== 'selesai') || data[0];
      setKelasAktifId((prev) => prev ?? aktif?.kelasId ?? null);
    } catch (err) { setError(err.message); }
    finally { setMemuat(false); }
  }, []);

  useEffect(() => { muat(); }, [muat]);

  const daftarKelas = useMemo(() => {
    const peta = new Map();
    sesi.forEach((item) => peta.set(item.kelasId, item));
    return [...peta.values()];
  }, [sesi]);
  const kelasAktif = daftarKelas.find((item) => item.kelasId === kelasAktifId) || daftarKelas[0];
  const sesiSiap = sesi.filter((item) => item.status !== 'selesai' && (!kelasAktif || item.kelasId === kelasAktif.kelasId));
  const riwayat = sesi.filter((item) => item.status === 'selesai').slice(0, 5);
  const guru = sesi[0];

  function gantiKelas() {
    if (daftarKelas.length < 2) return;
    const index = daftarKelas.findIndex((item) => item.kelasId === kelasAktif?.kelasId);
    setKelasAktifId(daftarKelas[(index + 1) % daftarKelas.length].kelasId);
  }
  function keluar() {
    keluarSmartboard();
    localStorage.removeItem('dolan-smartboard-keluar-pada');
    navigate('/', { replace: true });
  }

  return (
    <section className="arena-home">
      <header className="arena-home-topbar">
        <div className="arena-home-brand"><LogoGameEdu /><strong>GameEdu Arena</strong></div>
        <div className="arena-home-user">
          <span>{guru?.namaGuru || 'Guru'} · {guru?.mapelGuru || guru?.mapel || 'Mata pelajaran'}</span>
          <button type="button" onClick={keluar}>Keluar</button>
        </div>
      </header>

      <h1>Selamat datang, siap main?</h1>
      <p className="arena-home-subtitle">Sesi yang dibuat di dashboard guru muncul di sini.</p>
      {error && <div className="arena-home-error" role="alert">{error}</div>}

      <div className="arena-home-grid">
        <div>
          <h2 className="arena-home-section">Sesi siap dimainkan</h2>
          {memuat ? <div className="arena-home-empty">Memuat sesi…</div> : sesiSiap.length === 0 ? (
            <div className="arena-home-empty">Belum ada sesi siap dimainkan untuk kelas ini.</div>
          ) : (
            <div className="arena-home-session-list">
              {sesiSiap.map((item, index) => (
                <article key={item.id} className="arena-home-session">
                  <span className={`arena-home-template-icon warna-${index % 3}`}>{singkatanTemplate(item)}</span>
                  <div>
                    <h3>{namaTemplate(item)}</h3>
                    <p>{item.bab ? `${item.bab} · ` : ''}{item.namaKuis} · {item.jumlahSoal ?? 0} soal · mode {item.mode === 'arena' ? 'Arena (tim)' : 'Latihan'}</p>
                  </div>
                  <Link to={ruteTemplate(item)}>Buka di layar</Link>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="arena-home-side">
          <article className="arena-home-side-card">
            <p>Kelas aktif</p>
            <h2>{kelasAktif?.namaKelas || 'Belum ada kelas'}</h2>
            <span>{kelasAktif?.jumlahSiswaKelas ?? 0} siswa terdaftar</span>
            <button type="button" onClick={gantiKelas} disabled={daftarKelas.length < 2}>Ganti kelas</button>
          </article>

          <article className="arena-home-side-card arena-home-history">
            <p>Riwayat sesi</p>
            {riwayat.length === 0 ? <span>Belum ada riwayat sesi.</span> : riwayat.map((item) => (
              <div key={item.id}>
                <span>{namaTemplate(item)} · {item.bab || item.namaKuis}</span>
                <small>Selesai · {labelWaktu(item)}</small>
              </div>
            ))}
          </article>
        </aside>
      </div>
    </section>
  );
}
