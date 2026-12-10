import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ambilDaftarSesi, ambilGuru } from '../../services/api.js';

export default function BerandaPage() {
  const guru = ambilGuru();
  const [sesi, setSesi] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    ambilDaftarSesi()
      .then(setSesi)
      .catch((err) => setError(err.message));
  }, []);

  const berlangsung = sesi.filter((item) => item.status === 'berlangsung').length;
  const terjadwal = sesi.filter((item) => item.status === 'terjadwal').length;

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Beranda</p>
          <h1>Halo, {guru?.nama || 'Guru'}</h1>
          <p>Fondasi DOLAN sudah tersambung ke API. Kelola sesi game dari sini.</p>
        </div>
        <Link className="button primary" to="/guru/sesi-game/baru">+ Buat sesi</Link>
      </header>
      {error && <div className="alert error">{error}</div>}
      <section className="stats-grid">
        <article className="card stat"><span>Total sesi</span><strong>{sesi.length}</strong></article>
        <article className="card stat"><span>Berlangsung</span><strong>{berlangsung}</strong></article>
        <article className="card stat"><span>Terjadwal</span><strong>{terjadwal}</strong></article>
      </section>
      <section className="card">
        <h2>Sesi terbaru</h2>
        {sesi.length === 0 ? (
          <p>Belum ada sesi. Buat sesi pertama untuk mendapatkan kode room.</p>
        ) : (
          <ul className="simple-list">
            {sesi.slice(0, 5).map((item) => (
              <li key={item.id}>
                <span><strong>{item.nama}</strong><small>{item.namaKuis} · {item.namaKelas}</small></span>
                <code>{item.kodeRoom}</code>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
