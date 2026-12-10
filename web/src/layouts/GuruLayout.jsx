import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ambilGuru, keluarGuru } from '../services/api.js';

export default function GuruLayout() {
  const navigate = useNavigate();
  const guru = ambilGuru();

  function keluar() {
    keluarGuru();
    navigate('/guru/login', { replace: true });
  }

  return (
    <div className="guru-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark">D</span>
          <span>
            <strong>DOLAN</strong>
            <small>Dashboard Guru</small>
          </span>
        </div>
        <nav className="nav">
          <NavLink to="/guru" end>Beranda</NavLink>
          <NavLink to="/guru/sesi-game">Sesi Game</NavLink>
          <NavLink to="/guru/bank-soal">Bank Soal</NavLink>
          <NavLink to="/guru/kelas-siswa">Kelas &amp; Siswa</NavLink>
          <NavLink to="/guru/laporan">Laporan</NavLink>
          <NavLink to="/guru/pengaturan">Pengaturan</NavLink>
          <NavLink to="/arena">Arena Smartboard</NavLink>
        </nav>
        <div className="sidebar-footer">
          <strong>{guru?.nama || 'Guru'}</strong>
          <span>{guru?.sekolah || guru?.email || ''}</span>
          <button type="button" className="button ghost" onClick={keluar}>Keluar</button>
        </div>
      </aside>
      <main className="guru-main">
        <Outlet />
      </main>
    </div>
  );
}
