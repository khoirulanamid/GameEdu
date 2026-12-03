import { useEffect, useState } from 'react';
import {
  BrowserRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import Layout from './components/Layout';
import PlaceholderPage from './components/PlaceholderPage';
import Toast from './components/Toast';
import type { Kuis } from '@gameedu/types';
import { Soal, soalContoh } from './data/soal';
import {
  bacaKuis,
  bacaSemuaSoal,
  bacaSesi,
  simpanKuis,
  simpanSemuaSoal,
  simpanSesi,
} from './lib/storage';
import { SesiGame as SesiGameItem, sesiContoh } from './data/sesi';
import BuatSesi from './pages/BuatSesi';

import Dashboard from './pages/Dashboard';
import Pengaturan from './pages/Pengaturan';
import SesiGame from './pages/SesiGame';
import SoalForm from './pages/SoalForm';
import SoalList from './pages/SoalList';
import KuisBaru from './pages/KuisBaru';

function ToastHost() {
  const location = useLocation();
  const navigate = useNavigate();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    const pesan = (location.state as { toast?: string } | null)?.toast;
    if (pesan) {
      setToast(pesan);
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  if (!toast) return null;
  return <Toast message={toast} onClose={() => setToast(null)} />;
}

export default function App() {
  const [daftarSoal, setDaftarSoal] = useState<Soal[]>(() =>
    bacaSemuaSoal(soalContoh),
  );
  const [daftarSesi, setDaftarSesi] = useState<SesiGameItem[]>(() =>
    bacaSesi(sesiContoh),
  );

  const [daftarKuis, setDaftarKuis] = useState<Kuis[]>(() => bacaKuis());

  const handleTambahSoal = (soal: Soal) => {
    setDaftarSoal((prev) => {
      const berikutnya = [...prev, soal];
      simpanSemuaSoal(berikutnya);
      return berikutnya;
    });
  };

  const handleEditSoal = (soal: Soal) => {
    setDaftarSoal((prev) => {
      const berikutnya = prev.map((item) =>
        item.id === soal.id ? soal : item,
      );
      simpanSemuaSoal(berikutnya);
      return berikutnya;
    });
  };

  const handleHapusSoal = (id: string) => {
    setDaftarSoal((prev) => {
      const berikutnya = prev.filter((soal) => soal.id !== id);
      simpanSemuaSoal(berikutnya);
      return berikutnya;
    });
  };

  const handleTambahKuis = (kuis: Kuis) => {
    setDaftarKuis((prev) => {
      const berikutnya = [...prev, kuis];
      simpanKuis(berikutnya);
      return berikutnya;
    });
  };

  const handleEditKuis = (kuis: Kuis) => {
    setDaftarKuis((prev) => {
      const berikutnya = prev.map((item) =>
        item.id === kuis.id ? kuis : item,
      );
      simpanKuis(berikutnya);
      return berikutnya;
    });
  };

  const handleResetSoal = () => {
    setDaftarSoal(soalContoh);
    simpanSemuaSoal(soalContoh);
  };

  const handleTambahSesi = (sesi: SesiGameItem) => {
    setDaftarSesi((prev) => {
      const berikutnya = [sesi, ...prev];
      simpanSesi(berikutnya);
      return berikutnya;
    });
  };

  const handleEditSesi = (sesi: SesiGameItem) => {
    setDaftarSesi((prev) => {
      const berikutnya = prev.map((item) =>
        item.id === sesi.id ? sesi : item,
      );
      simpanSesi(berikutnya);
      return berikutnya;
    });
  };

  const handleHapusSesi = (id: string) => {
    setDaftarSesi((prev) => {
      const berikutnya = prev.filter((item) => item.id !== id);
      simpanSesi(berikutnya);
      return berikutnya;
    });
  };

  const handleDuplikatSesi = (sesi: SesiGameItem) => {
    const salinan: SesiGameItem = {
      ...sesi,
      id: `sesi-${Date.now()}`,
      nama: `${sesi.nama} (salinan)`,
      status: 'Draf',
    };
    setDaftarSesi((prev) => {
      const indeksAsli = prev.findIndex((item) => item.id === sesi.id);
      const berikutnya =
        indeksAsli >= 0
          ? [
              ...prev.slice(0, indeksAsli + 1),
              salinan,
              ...prev.slice(indeksAsli + 1),
            ]
          : [salinan, ...prev];
      simpanSesi(berikutnya);
      return berikutnya;
    });
  };

  const handleResetSesi = () => {
    setDaftarSesi(sesiContoh);
    simpanSesi(sesiContoh);
  };

  return (
    <BrowserRouter>
      <ToastHost />
      <Layout daftarSoal={daftarSoal}>
        <Routes>
          <Route path="/" element={<Dashboard daftarSoal={daftarSoal} />} />
          <Route
            path="/bank-soal"
            element={
              <SoalList
                daftarSoal={daftarSoal}
                onHapusSoal={handleHapusSoal}
                onResetSoal={handleResetSoal}
              />
            }
          />
          <Route
            path="/bank-soal/tambah"
            element={
              <SoalForm
                daftarSoal={daftarSoal}
                onTambah={handleTambahSoal}
                onEdit={handleEditSoal}
              />
            }
          />
          <Route
            path="/bank-soal/edit/:id"
            element={
              <SoalForm
                daftarSoal={daftarSoal}
                onTambah={handleTambahSoal}
                onEdit={handleEditSoal}
              />
            }
          />
          <Route
            path="/bank-soal/kuis-baru"
            element={
              <KuisBaru
                daftarKuis={daftarKuis}
                daftarSoal={daftarSoal}
                onTambah={handleTambahKuis}
                onEdit={handleEditKuis}
              />
            }
          />
          <Route
            path="/bank-soal/kuis-baru/:id"
            element={
              <KuisBaru
                daftarKuis={daftarKuis}
                daftarSoal={daftarSoal}
                onTambah={handleTambahKuis}
                onEdit={handleEditKuis}
              />
            }
          />
          <Route
            path="/sesi-game"
            element={
              <SesiGame
                daftarSesi={daftarSesi}
                daftarKuis={daftarKuis}
                onHapusSesi={handleHapusSesi}
                onDuplikatSesi={handleDuplikatSesi}
                onResetSesi={handleResetSesi}
              />
            }
          />
          <Route
            path="/sesi-game/baru"
            element={
              <BuatSesi
                key="sesi-baru"
                daftarSesi={daftarSesi}
                daftarKuis={daftarKuis}
                daftarSoal={daftarSoal}
                onTambah={handleTambahSesi}
                onEdit={handleEditSesi}
              />
            }
          />
          <Route
            path="/sesi-game/edit/:id"
            element={
              <BuatSesi
                key="sesi-edit"
                daftarSesi={daftarSesi}
                daftarKuis={daftarKuis}
                daftarSoal={daftarSoal}
                onTambah={handleTambahSesi}
                onEdit={handleEditSesi}
              />
            }
          />
          <Route
            path="/kelas-siswa"
            element={
              <PlaceholderPage
                badgeText="Data Kelas"
                title="Kelas & Siswa"
                subtitle="Daftar kelas dan rombongan belajar yang terhubung ke sesi permainan GameEdu."
                items={[
                  {
                    badge: 'VII-A · Aktif',
                    title: 'Kelas VII-A (32 Siswa)',
                    description:
                      'Kelas matematika bangun datar sesi pagi. Terhubung dengan smartboard ruang kelas.',
                    meta: '32 siswa terdaftar · Wali kelas aktif',
                  },
                  {
                    badge: 'VII-B · Aktif',
                    title: 'Kelas VII-B (32 Siswa)',
                    description:
                      'Siap mengikuti sesi latihan mandiri maupun permainan kelompok di kelas.',
                    meta: '32 siswa terdaftar · Siap main',
                  },
                  {
                    badge: 'VIII-A · Aktif',
                    title: 'Kelas VIII-A (32 Siswa)',
                    description:
                      'Mengulang konsep keliling dan luas bangun datar sebagai materi pengayaan.',
                    meta: '32 siswa terdaftar · Pengayaan',
                  },
                  {
                    badge: 'VIII-B · Aktif',
                    title: 'Kelas VIII-B (32 Siswa)',
                    description:
                      'Terdaftar untuk uji coba permainan interaktif Territory Grid.',
                    meta: '32 siswa terdaftar · Uji coba',
                  },
                ]}
              />
            }
          />
          <Route
            path="/laporan"
            element={
              <PlaceholderPage
                badgeText="Rekap Nilai"
                title="Laporan Hasil Belajar"
                subtitle="Ringkasan hasil sesi kuis dan tingkat ketuntasan siswa pada materi Bangun Datar."
                items={[
                  {
                    badge: 'Akurasi 84%',
                    title: 'Sesi Speed Clash · Kelas VII-A',
                    description:
                      'Rata-rata waktu jawab 14 detik per soal dengan tingkat pemahaman tinggi pada materi Persegi dan Segitiga.',
                    meta: '32 peserta · Selesai',
                  },
                  {
                    badge: 'Akurasi 79%',
                    title: 'Sesi Territory Grid · Kelas VII-B',
                    description:
                      'Soal luas trapesium dan belah ketupat menjadi tantangan utama yang perlu dibahas ulang di kelas.',
                    meta: '4 tim peserta · Selesai',
                  },
                ]}
              />
            }
          />
          <Route path="/pengaturan" element={<Pengaturan />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
