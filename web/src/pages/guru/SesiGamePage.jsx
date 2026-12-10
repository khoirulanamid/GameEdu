import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ambilDaftarSesi, hapusSesi } from '../../services/api.js';

const FILTER = [
  ['', 'Semua'],
  ['berlangsung', 'Berlangsung'],
  ['terjadwal', 'Terjadwal'],
  ['selesai', 'Selesai'],
  ['draf', 'Draf'],
];

function formatJadwal(value) {
  if (!value) return 'Belum dijadwalkan';
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export default function SesiGamePage() {
  const [status, setStatus] = useState('');
  const [sesi, setSesi] = useState([]);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      setSesi(await ambilDaftarSesi(status || undefined));
    } catch (err) {
      setError(err.message);
    } finally {
      setMemuat(false);
    }
  }, [status]);

  useEffect(() => {
    muat();
  }, [muat]);

  async function hapus(item) {
    if (!window.confirm(`Hapus sesi “${item.nama}”?`)) return;
    setError('');
    setPesan('');
    try {
      await hapusSesi(item.id);
      setPesan('Sesi berhasil dihapus.');
      await muat();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Sesi Game</p>
          <h1>Sesi game</h1>
          <p>Data sesi dibaca langsung dari MySQL melalui API DOLAN.</p>
        </div>
        <Link className="button primary" to="/guru/sesi-game/baru">+ Buat sesi</Link>
      </header>

      <div className="filter-row">
        {FILTER.map(([value, label]) => (
          <button
            key={value || 'semua'}
            type="button"
            className={status === value ? 'chip active' : 'chip'}
            onClick={() => setStatus(value)}
          >
            {label}
          </button>
        ))}
      </div>

      {error && <div className="alert error">{error}</div>}
      {pesan && <div className="alert success">{pesan}</div>}

      <section className="card table-card">
        {memuat ? (
          <p>Memuat sesi…</p>
        ) : sesi.length === 0 ? (
          <div className="empty">
            <strong>Belum ada sesi</strong>
            <p>Buat sesi baru untuk mendapatkan kode room.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Sesi</th>
                  <th>Template</th>
                  <th>Kelas</th>
                  <th>Jadwal</th>
                  <th>Status</th>
                  <th>Kode room</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sesi.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.nama}</strong><small>{item.namaKuis} · {item.mode}</small></td>
                    <td>{item.template === 'speed_clash' ? 'Speed Clash' : 'Rebut Sawah'}</td>
                    <td>{item.namaKelas}</td>
                    <td>{formatJadwal(item.jadwal)}</td>
                    <td><span className="badge">{item.status}</span></td>
                    <td><code className="room-code">{item.kodeRoom}</code></td>
                    <td>
                      <div className="actions">
                        <Link className="button small" to={`/guru/sesi-game/${item.id}/edit`} state={{ sesi: item }}>
                          Ubah
                        </Link>
                        <button type="button" className="button small danger" onClick={() => hapus(item)}>
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
