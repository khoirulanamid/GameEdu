import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { ambilGuru, keluarGuru } from '../services/api.js';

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

export default function AdminLayout() {
  const navigate = useNavigate();
  const admin = ambilGuru();
  const [sidebarOpen, setSidebarOpen] = useState(false);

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
              <div className="brand-subtitle">Dashboard Admin</div>
            </div>
          </div>
          <nav className="sidebar-nav" aria-label="Menu Admin">
            <NavLink to="/admin/guru" onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
              <span className="nav-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <path d="M20 8v6" />
                  <path d="M23 11h-6" />
                </svg>
              </span>
              <span>Kelola Guru</span>
            </NavLink>
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="teacher-card">
            <div className="teacher-card-badge">Ruang Admin</div>
            <div className="teacher-card-name">{admin?.nama || 'Admin'}</div>
            <div className="teacher-card-meta">{admin?.sekolah || admin?.email || ''}</div>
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
