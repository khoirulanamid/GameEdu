import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ambilGuru, keluarGuru } from '../services/api.js';

const menu = [
  { to: '/guru', label: 'Dashboard', end: true, icon: <><path d="M3 10.5L12 3l9 7.5" /><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" /></> },
  { to: '/guru/bank-soal', label: 'Bank Soal', icon: <><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h10" /></> },
  { to: '/guru/sesi', label: 'Sesi Game', icon: <><rect x="2" y="6" width="20" height="12" rx="6" /><path d="M6 12h4" /><path d="M8 10v4" /><circle cx="15.5" cy="11" r="1" fill="currentColor" /><circle cx="17.5" cy="13" r="1" fill="currentColor" /></> },
  { to: '/guru/kelas', label: 'Kelas & Siswa', icon: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></> },
  { to: '/guru/laporan', label: 'Laporan', icon: <><path d="M3 3v18h18" /><path d="M7 16v-4" /><path d="M12 16V8" /><path d="M17 16v-7" /></> },
  { to: '/guru/pengaturan', label: 'Pengaturan', icon: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1" /></> },
  { href: import.meta.env.VITE_SMARTBOARD_URL || 'http://localhost:5174', label: 'Arena Smartboard', icon: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M8 21h8" /><path d="M12 17v4" /></> },
];

function Logo() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="3" width="8" height="8" rx="2.5" fill="#F8B878" />
      <rect x="13" y="3" width="8" height="8" rx="2.5" fill="#DCE4FF" />
      <rect x="3" y="13" width="8" height="8" rx="2.5" fill="#5BE3B8" />
      <rect x="13" y="13" width="8" height="8" rx="2.5" fill="#F598CB" />
    </svg>
  );
}

export default function GuruLayout() {
  const navigate = useNavigate();
  const [guru, setGuru] = useState(() => ambilGuru());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const perbaruiGuru = (event) => {
      setGuru(event?.detail ?? ambilGuru());
    };
    window.addEventListener('dolan-guru-updated', perbaruiGuru);
    window.addEventListener('storage', perbaruiGuru);
    return () => {
      window.removeEventListener('dolan-guru-updated', perbaruiGuru);
      window.removeEventListener('storage', perbaruiGuru);
    };
  }, []);

  function keluar() {
    keluarGuru();
    navigate('/login', { replace: true });
  }

  return (
    <div className="app-shell">
      <header className="mobile-topbar">
        <div className="mobile-brand">
          <div className="brand-logo"><Logo /></div>
          <span className="brand-title">GameEdu</span>
        </div>
        <button type="button" className="menu-toggle-btn" onClick={() => setSidebarOpen((value) => !value)} aria-label="Buka menu navigasi">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></svg>
        </button>
      </header>

      <div className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)} aria-hidden="true" />
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div>
          <div className="brand-box">
            <div className="brand-logo"><Logo /></div>
            <div>
              <div className="brand-title">GameEdu</div>
              <div className="brand-subtitle">Dashboard Guru</div>
            </div>
          </div>
          <nav className="sidebar-nav" aria-label="Menu Guru">
            {menu.map((item) => {
              const isi = (<>
                <span className="nav-icon">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{item.icon}</svg>
                </span>
                <span>{item.label}</span>
              </>);
              return item.href ? (
                <a key={item.href} href={item.href} target="_blank" rel="noreferrer" onClick={() => setSidebarOpen(false)} className="nav-item">{isi}</a>
              ) : (
                <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>{isi}</NavLink>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="teacher-card">
            <div className="teacher-card-badge">Ruang Guru</div>
            <div className="teacher-card-name">{guru?.nama || 'Guru'}</div>
            <div className="teacher-card-meta">{guru?.sekolah || guru?.email || ''}</div>
            <button type="button" className="teacher-logout" onClick={keluar}>Keluar</button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <div className="page-container"><Outlet /></div>
      </main>
    </div>
  );
}
