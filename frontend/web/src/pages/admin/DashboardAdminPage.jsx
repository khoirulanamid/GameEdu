import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ambilDaftarGuruAdmin, ambilRiwayatGuruAdmin } from '../../services/api.js';
import '../../styles/kuis-soal.css';

export default function DashboardAdminPage() {
  const [daftar, setDaftar] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    async function muat() {
      try {
        const [akun, aktivitas] = await Promise.all([
          ambilDaftarGuruAdmin(),
          ambilRiwayatGuruAdmin(),
        ]);
        setDaftar(akun);
        setRiwayat(aktivitas.slice(0, 5));
      } catch (err) {
        setError(err.message || 'Gagal memuat dashboard admin.');
      } finally {
        setMemuat(false);
      }
    }
    muat();
  }, []);

  const ringkasan = useMemo(() => ({
    total: daftar.length,
    guruAktif: daftar.filter((item) => item.peran === 'guru' && item.status === 'aktif').length,
    guruNonaktif: daftar.filter((item) => item.peran === 'guru' && item.status === 'nonaktif').length,
    admin: daftar.filter((item) => item.peran === 'admin').length,
  }), [daftar]);

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-page-header-card">
        <div>
          <h1 className="dolan-page-title">Dashboard Admin</h1>
          <p className="dolan-page-subtitle">Ringkasan akun dan perubahan terakhir di GameEdu.</p>
        </div>
        <Link className="dolan-btn-primary" to="/admin/guru">Kelola Guru</Link>
      </section>

      {error && <div className="dolan-alert-error" role="alert">{error}</div>}

      <section className="dolan-admin-summary" aria-label="Ringkasan akun">
        <div className="dolan-card"><strong>{memuat ? '-' : ringkasan.total}</strong><span>Total akun</span></div>
        <div className="dolan-card"><strong>{memuat ? '-' : ringkasan.guruAktif}</strong><span>Guru aktif</span></div>
        <div className="dolan-card"><strong>{memuat ? '-' : ringkasan.guruNonaktif}</strong><span>Guru nonaktif</span></div>
        <div className="dolan-card"><strong>{memuat ? '-' : ringkasan.admin}</strong><span>Admin</span></div>
      </section>

      <section className="dolan-card dolan-admin-history">
        <h2>Perubahan Terakhir</h2>
        {memuat ? (
          <p className="dolan-muted-text">Memuat riwayat...</p>
        ) : riwayat.length === 0 ? (
          <p className="dolan-muted-text">Belum ada perubahan akun yang tercatat.</p>
        ) : (
          <ul>
            {riwayat.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.detail}</strong>
                  <span>Oleh {item.admin_nama || 'Admin'}</span>
                </div>
                <time>{new Date(item.created_at).toLocaleString('id-ID')}</time>
              </li>
            ))}
          </ul>
        )}
        <p><Link to="/admin/riwayat">Lihat semua riwayat</Link></p>
      </section>
    </div>
  );
}
