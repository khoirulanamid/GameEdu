import { Navigate, Route, Routes } from 'react-router-dom';
import ArenaLayout from './layouts/ArenaLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import GuruLayout from './layouts/GuruLayout.jsx';
import ArenaBerandaPage from './pages/arena/ArenaBerandaPage.jsx';
import ArenaLoginPage from './pages/arena/ArenaLoginPage.jsx';
import RebutSawahPage from './pages/arena/RebutSawahPage.jsx';
import SpeedClashPage from './pages/arena/SpeedClashPage.jsx';
import BankSoalPage from './pages/guru/BankSoalPage.jsx';
import BerandaPage from './pages/guru/BerandaPage.jsx';
import FormSoalPage from './pages/guru/FormSoalPage.jsx';
import KelasSiswaPage from './pages/guru/KelasSiswaPage.jsx';
import DashboardAdminPage from './pages/admin/DashboardAdminPage.jsx';
import KelolaGuruPage from './pages/admin/KelolaGuruPage.jsx';
import PengaturanAdminPage from './pages/admin/PengaturanAdminPage.jsx';
import RiwayatAdminPage from './pages/admin/RiwayatAdminPage.jsx';
import LaporanPage from './pages/guru/LaporanPage.jsx';
import PengaturanPage from './pages/guru/PengaturanPage.jsx';
import FormSesiPage from './pages/guru/FormSesiPage.jsx';
import LoginPage from './pages/guru/LoginPage.jsx';
import SesiGamePage from './pages/guru/SesiGamePage.jsx';
import { ambilGuru, ambilTokenGuru, ambilTokenSmartboard } from './services/api.js';

function WajibLoginGuru({ children }) {
  if (!ambilTokenGuru()) return <Navigate to="/login" replace />;
  return children;
}

function WajibAdmin({ children }) {
  if (!ambilTokenGuru()) return <Navigate to="/login" replace />;
  if (ambilGuru()?.peran !== 'admin') {
    return <Navigate to="/guru" replace state={{ pesan: 'Halaman itu khusus admin.' }} />;
  }
  return children;
}

function WajibPairingSmartboard({ children }) {
  if (!ambilTokenSmartboard()) return <Navigate to="/arena" replace />;
  return children;
}

export default function Router() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/guru" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/guru"
        element={
          <WajibLoginGuru>
            <GuruLayout />
          </WajibLoginGuru>
        }
      >
        <Route index element={<BerandaPage />} />
        <Route path="bank-soal" element={<BankSoalPage />} />
        <Route path="soal/baru" element={<FormSoalPage />} />
        <Route path="soal/:id/edit" element={<FormSoalPage />} />
        <Route path="kelas" element={<KelasSiswaPage />} />
        <Route path="laporan" element={<LaporanPage />} />
        <Route path="pengaturan" element={<PengaturanPage />} />
        <Route path="admin/guru" element={<Navigate to="/admin/guru" replace />} />
        <Route path="sesi" element={<SesiGamePage />} />
        <Route path="sesi/baru" element={<FormSesiPage />} />
        <Route path="sesi/:id/edit" element={<FormSesiPage />} />
      </Route>
      <Route
        path="/admin"
        element={
          <WajibAdmin>
            <AdminLayout />
          </WajibAdmin>
        }
      >
        <Route index element={<DashboardAdminPage />} />
        <Route path="guru" element={<KelolaGuruPage />} />
        <Route path="riwayat" element={<RiwayatAdminPage />} />
        <Route path="pengaturan" element={<PengaturanAdminPage />} />
      </Route>
      <Route path="/arena" element={<ArenaLayout />}>
        <Route index element={<ArenaLoginPage />} />
        <Route
          path="beranda"
          element={
            <WajibPairingSmartboard>
              <ArenaBerandaPage />
            </WajibPairingSmartboard>
          }
        />
        <Route
          path="speed/:kodeRoom"
          element={
            <WajibPairingSmartboard>
              <SpeedClashPage />
            </WajibPairingSmartboard>
          }
        />
        <Route
          path="sawah/:kodeRoom"
          element={
            <WajibPairingSmartboard>
              <RebutSawahPage />
            </WajibPairingSmartboard>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/guru" replace />} />
    </Routes>
  );
}
