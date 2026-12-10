import { Navigate, Route, Routes } from 'react-router-dom';
import ArenaLayout from './layouts/ArenaLayout.jsx';
import GuruLayout from './layouts/GuruLayout.jsx';
import ArenaBerandaPage from './pages/arena/ArenaBerandaPage.jsx';
import ArenaLoginPage from './pages/arena/ArenaLoginPage.jsx';
import RebutSawahPage from './pages/arena/RebutSawahPage.jsx';
import SpeedClashPage from './pages/arena/SpeedClashPage.jsx';
import BerandaPage from './pages/guru/BerandaPage.jsx';
import FormSesiPage from './pages/guru/FormSesiPage.jsx';
import LoginPage from './pages/guru/LoginPage.jsx';
import SesiGamePage from './pages/guru/SesiGamePage.jsx';
import { ambilTokenGuru, ambilTokenSmartboard } from './services/api.js';

function WajibLoginGuru({ children }) {
  if (!ambilTokenGuru()) return <Navigate to="/guru/login" replace />;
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
      <Route path="/guru/login" element={<LoginPage />} />
      <Route
        path="/guru"
        element={
          <WajibLoginGuru>
            <GuruLayout />
          </WajibLoginGuru>
        }
      >
        <Route index element={<BerandaPage />} />
        <Route path="sesi-game" element={<SesiGamePage />} />
        <Route path="sesi-game/baru" element={<FormSesiPage />} />
        <Route path="sesi-game/:id/edit" element={<FormSesiPage />} />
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
          path="speed-clash/:id"
          element={
            <WajibPairingSmartboard>
              <SpeedClashPage />
            </WajibPairingSmartboard>
          }
        />
        <Route
          path="rebut-sawah/:id"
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
