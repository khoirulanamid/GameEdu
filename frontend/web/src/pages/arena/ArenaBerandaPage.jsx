import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import RoomCode from '../../components/arena/RoomCode.jsx';
import {
  ambilSesiArena,
  ambilSmartboard,
  keluarSmartboard,
} from '../../services/api.js';

function formatJadwal(value) {
  if (!value) return 'Siap dimainkan';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function ruteTemplate(item) {
  return item.template === 'rebut_sawah'
    ? `/arena/sawah/${item.kode_room}`
    : `/arena/speed/${item.kode_room}`;
}

export default function ArenaBerandaPage() {
  const navigate = useNavigate();
  const smartboard = ambilSmartboard();
  const [sesi, setSesi] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      setSesi(await ambilSesiArena());
    } catch (err) {
      setError(err.message);
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  function putuskan() {
    keluarSmartboard();
    navigate('/arena', { replace: true });
  }

  const sesiAktif = sesi.filter((item) => item.status !== 'selesai');
  const sesiSelesai = sesi.filter((item) => item.status === 'selesai');

  return (
    <section className="arena-board">
      <header className="arena-topbar">
        <div>
          <p className="eyebrow light">DOLAN Arena · Smartboard</p>
          <h1>{smartboard?.nama || 'Smartboard Kelas'}</h1>
          <p className="arena-muted">Pilih sesi yang siap dijalankan bersama siswa di layar kelas.</p>
        </div>
        <div className="actions">
          <button type="button" className="button ghost" onClick={muat} disabled={memuat}>
            Muat ulang
          </button>
          <button type="button" className="button ghost" onClick={putuskan}>
            Ganti smartboard
          </button>
          <Link className="button primary" to="/guru">
            Dashboard Guru
          </Link>
        </div>
      </header>

      {error && <div className="alert error">{error}</div>}

      {memuat ? (
        <div className="arena-panel">
          <p className="arena-muted">Memuat daftar sesi arena…</p>
        </div>
      ) : sesi.length === 0 ? (
        <div className="arena-panel arena-empty">
          <h3>Belum ada sesi siap main</h3>
          <p className="arena-muted">
            Buat sesi dengan status terjadwal atau berlangsung dari dashboard guru.
          </p>
        </div>
      ) : (
        <>
          <div className="arena-section-head">
            <h2>Sesi Siap Main</h2>
            <span>{sesiAktif.length} sesi</span>
          </div>
          {sesiAktif.length === 0 ? (
            <div className="arena-panel">
              <p className="arena-muted">Tidak ada sesi terjadwal atau berlangsung saat ini.</p>
            </div>
          ) : (
            <div className="arena-session-grid">
              {sesiAktif.map((item) => (
                <article key={item.id} className="arena-session-card">
                  <div className="arena-session-top">
                    <span className="arena-pill">
                      {item.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash'}
                    </span>
                    <span className="arena-status-pill">{item.status}</span>
                  </div>
                  <h3>{item.nama}</h3>
                  <p className="arena-muted">
                    {item.namaKuis} · {item.namaKelas}
                  </p>
                  <div className="arena-session-meta">
                    <span>{item.jumlahSoal ?? 0} soal</span>
                    <span>{item.jumlahPeserta ?? 0} peserta</span>
                    <span>{formatJadwal(item.jadwal)}</span>
                  </div>
                  <RoomCode kode={item.kodeRoom} />
                  <Link className="button primary arena-full-btn" to={ruteTemplate(item)}>
                    Masuk Arena
                  </Link>
                </article>
              ))}
            </div>
          )}

          {sesiSelesai.length > 0 && (
            <>
              <div className="arena-section-head">
                <h2>Riwayat Sesi Selesai</h2>
                <span>{sesiSelesai.length} sesi</span>
              </div>
              <div className="arena-session-grid">
                {sesiSelesai.map((item) => (
                  <article key={item.id} className="arena-session-card selesai">
                    <div className="arena-session-top">
                      <span className="arena-pill">
                        {item.template === 'rebut_sawah' ? 'Rebut Sawah' : 'Speed Clash'}
                      </span>
                      <span className="arena-status-pill">{item.status}</span>
                    </div>
                    <h3>{item.nama}</h3>
                    <p className="arena-muted">
                      {item.namaKuis} · {item.namaKelas}
                    </p>
                    <Link className="button ghost arena-full-btn" to={ruteTemplate(item)}>
                      Lihat Rekap Arena
                    </Link>
                  </article>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
}
