import { useEffect, useState } from 'react';
import { ambilRiwayatGuruAdmin } from '../../services/api.js';
import '../../styles/kuis-soal.css';

export default function RiwayatAdminPage() {
  const [riwayat, setRiwayat] = useState([]);
  const [error, setError] = useState('');
  const [memuat, setMemuat] = useState(true);

  useEffect(() => {
    ambilRiwayatGuruAdmin()
      .then(setRiwayat)
      .catch((err) => setError(err.message || 'Gagal memuat riwayat aktivitas.'))
      .finally(() => setMemuat(false));
  }, []);

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-page-header-card">
        <div>
          <h1 className="dolan-page-title">Riwayat Aktivitas</h1>
          <p className="dolan-page-subtitle">Catatan tambah, ubah, status, dan reset kata sandi akun.</p>
        </div>
      </section>
      {error && <div className="dolan-alert-error" role="alert">{error}</div>}
      <section className="dolan-card dolan-admin-history">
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
      </section>
    </div>
  );
}
