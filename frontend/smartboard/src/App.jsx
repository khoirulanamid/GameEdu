import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ArenaLayout from './layouts/ArenaLayout.jsx';
import ArenaBerandaPage from './pages/ArenaBerandaPage.jsx';
import ArenaLoginPage from './pages/ArenaLoginPage.jsx';
import RebutSawahPage from './pages/RebutSawahPage.jsx';
import SpeedClashPage from './pages/SpeedClashPage.jsx';
import { ambilPengaturanSmartboard, ambilTokenSmartboard, keluarSmartboard } from './services/api.js';
import './styles/arena.css';

function WajibPairing({ children }) {
  if (!ambilTokenSmartboard()) return <Navigate to="/" replace />;
  return children;
}

function KeluarOtomatis() {
  useEffect(() => {
    if (!ambilTokenSmartboard()) return undefined;
    let timer = null;
    let berhenti = false;
    const jadwalkan = (menit) => {
      clearTimeout(timer);
      if (!menit) return;
      timer = setTimeout(() => {
        keluarSmartboard();
        window.location.href = '/';
      }, menit * 60 * 1000);
    };
    let menitKeluar = 30;
    const segarkan = () => jadwalkan(menitKeluar);
    ambilPengaturanSmartboard()
      .then((data) => { if (!berhenti) { menitKeluar = Number(data?.keluarOtomatisMenit ?? 30); segarkan(); } })
      .catch(() => {});
    const acara = ['pointerdown', 'keydown', 'touchstart'];
    acara.forEach((nama) => window.addEventListener(nama, segarkan));
    return () => {
      berhenti = true;
      clearTimeout(timer);
      acara.forEach((nama) => window.removeEventListener(nama, segarkan));
    };
  }, []);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <KeluarOtomatis />
      <Routes>
        <Route path="/" element={<ArenaLayout />}>
          <Route index element={<ArenaLoginPage />} />
          <Route path="beranda" element={<WajibPairing><ArenaBerandaPage /></WajibPairing>} />
          <Route path="speed/:kodeRoom" element={<WajibPairing><SpeedClashPage /></WajibPairing>} />
          <Route path="sawah/:kodeRoom" element={<WajibPairing><RebutSawahPage /></WajibPairing>} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
