import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import ArenaLayout from './layouts/ArenaLayout.jsx';
import ArenaBerandaPage from './pages/ArenaBerandaPage.jsx';
import ArenaLoginPage from './pages/ArenaLoginPage.jsx';
import RebutSawahPage from './pages/RebutSawahPage.jsx';
import SpeedClashPage from './pages/SpeedClashPage.jsx';
import { ambilTokenSmartboard } from './services/api.js';
import './styles/arena.css';

function WajibPairing({ children }) {
  if (!ambilTokenSmartboard()) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <BrowserRouter>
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
