import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import type {
  Kuis,
  ModeGame,
  SesiGame,
  Soal,
  TemplateGame,
} from '@gameedu/types';
import { DAFTAR_KELAS_SESI, hitungSoalKuis } from '../data/sesi';

interface BuatSesiProps {
  daftarSesi: SesiGame[];
  daftarKuis: Kuis[];
  daftarSoal: Soal[];
  onTambah: (sesi: SesiGame) => void;
  onEdit: (sesi: SesiGame) => void;
}

interface TemplateOption {
  id: TemplateGame;
  title: string;
  badge: string;
  badgeClass: string;
  description: string;
  meta: string;
  disabled?: boolean;
}

const TEMPLATE_OPTIONS: TemplateOption[] = [
  {
    id: 'Speed Clash',
    title: 'Speed Clash',
    badge: 'MVP',
    badgeClass: 'template-pill-mvp',
    description:
      'Tercepat menjawab benar dapat poin terbanyak. Buzzer di HP siswa.',
    meta: 'C1–C2 · individu',
  },
  {
    id: 'Territory Grid',
    title: 'Territory Grid',
    badge: 'Bonus',
    badgeClass: 'template-pill-bonus',
    description:
      'Tim merebut petak papan di smartboard. Petak sulit bernilai lebih tinggi.',
    meta: 'C2–C3 · tim',
  },
  {
    id: 'Coin Wager',
    title: 'Coin Wager',
    badge: 'Semester depan',
    badgeClass: 'template-pill-soon',
    description:
      'Siswa mempertaruhkan koin sesuai keyakinan sebelum jawaban dibuka.',
    meta: 'C4–C5 · metakognisi',
    disabled: true,
  },
];

const MODE_OPTIONS: { id: ModeGame; label: string }[] = [
  { id: 'Latihan', label: 'Latihan · semua siswa main sampai akhir' },
  { id: 'Arena', label: 'Arena · eliminasi + revival' },
];

export default function BuatSesi({
  daftarSesi,
  daftarKuis,
  daftarSoal,
  onTambah,
  onEdit,
}: BuatSesiProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { id } = useParams();

  const sesiAwal = id ? daftarSesi.find((item) => item.id === id) : undefined;
  const isEditMode = Boolean(id);

  const navState = location.state as {
    kuisId?: string;
    idKuis?: string;
  } | null;
  const kuisDariBankSoal = navState?.kuisId ?? navState?.idKuis;

  const kuisAwalId = useMemo(() => {
    if (sesiAwal) return sesiAwal.kuisId;
    if (
      kuisDariBankSoal &&
      daftarKuis.some((k) => k.id === kuisDariBankSoal)
    ) {
      return kuisDariBankSoal;
    }
    return daftarKuis[0]?.id ?? '';
  }, [sesiAwal, kuisDariBankSoal, daftarKuis]);

  const jumlahSoalAwal = useMemo(() => {
    const kuisTarget = daftarKuis.find((k) => k.id === kuisAwalId);
    if (!kuisTarget) return '0';
    const tersedia = hitungSoalKuis(kuisTarget, daftarSoal);
    if (tersedia <= 0) return '0';
    return String(Math.min(10, tersedia));
  }, [daftarKuis, daftarSoal, kuisAwalId]);

  const [kelas, setKelas] = useState(
    sesiAwal?.kelas ?? DAFTAR_KELAS_SESI[0],
  );
  const [kuisId, setKuisId] = useState(kuisAwalId);
  const [jumlahSoal, setJumlahSoal] = useState(jumlahSoalAwal);
  const [template, setTemplate] = useState<TemplateGame>(
    sesiAwal && sesiAwal.template !== 'Coin Wager'
      ? sesiAwal.template
      : 'Speed Clash',
  );
  const [mode, setMode] = useState<ModeGame>(sesiAwal?.mode ?? 'Latihan');
  const [error, setError] = useState('');

  const opsiKelas = useMemo(() => {
    const daftar: string[] = [...DAFTAR_KELAS_SESI];
    if (sesiAwal?.kelas && !daftar.includes(sesiAwal.kelas)) {
      daftar.unshift(sesiAwal.kelas);
    }
    return daftar;
  }, [sesiAwal]);

  const kuisDipilih = useMemo(
    () => daftarKuis.find((k) => k.id === kuisId),
    [daftarKuis, kuisId],
  );

  const maksSoal = useMemo(() => {
    if (!kuisDipilih) return 0;
    return hitungSoalKuis(kuisDipilih, daftarSoal);
  }, [kuisDipilih, daftarSoal]);

  if (isEditMode && !sesiAwal) {
    return (
      <div>
        <section className="card page-header-card">
          <div>
            <h1 className="page-title">Sesi tidak ditemukan</h1>
            <p className="page-subtitle">
              Sesi game yang mau diedit sudah dihapus atau tautannya salah.
            </p>
          </div>
          <Link to="/sesi-game" className="btn-primary">
            <span>Kembali ke Sesi Game</span>
          </Link>
        </section>
      </div>
    );
  }

  const handleGantiKuis = (idBaru: string) => {
    setKuisId(idBaru);
    setError('');
    const kuisBaru = daftarKuis.find((k) => k.id === idBaru);
    if (kuisBaru) {
      const tersedia = hitungSoalKuis(kuisBaru, daftarSoal);
      setJumlahSoal(tersedia > 0 ? String(Math.min(10, tersedia)) : '0');
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!kelas.trim() || !kuisId.trim() || !kuisDipilih) {
      setError('Kelas, kuis, dan jumlah soal wajib diisi.');
      return;
    }

    const angkaSoal = Number(jumlahSoal);
    if (maksSoal === 0) {
      setError(
        'Kuis yang dipilih belum memiliki soal. Pilih kuis yang sudah berisi soal atau tambahkan soal di Bank Soal.',
      );
      return;
    }

    if (
      !jumlahSoal.trim() ||
      Number.isNaN(angkaSoal) ||
      !Number.isInteger(angkaSoal) ||
      angkaSoal < 1
    ) {
      setError('Jumlah soal wajib diisi (minimal 1 soal).');
      return;
    }

    if (angkaSoal > maksSoal) {
      setError(
        `Jumlah soal (${angkaSoal}) tidak boleh lebih dari jumlah soal yang ada di kuis ini (${maksSoal} soal).`,
      );
      return;
    }

    if (!template || template === 'Coin Wager') {
      setError(
        'Pilih template game yang tersedia (Speed Clash atau Territory Grid).',
      );
      return;
    }

    if (!mode) {
      setError('Pilih mode permainan terlebih dahulu.');
      return;
    }

    if (sesiAwal) {
      const sesiDiubah: SesiGame = {
        ...sesiAwal,
        kuisId,
        template,
        kelas,
        mode,
      };
      onEdit(sesiDiubah);
      navigate('/sesi-game', {
        state: { toast: 'Sesi game berhasil diubah!' },
      });
      return;
    }

    const sesiBaru: SesiGame = {
      id: `sesi-${Date.now()}`,
      nama: `Sesi ${kuisDipilih.nama}`,
      kuisId,
      template,
      kelas,
      jadwal: 'Hari ini',
      status: 'Terjadwal',
      mode,
    };

    onTambah(sesiBaru);
    navigate('/sesi-game', {
      state: { toast: 'Sesi game berhasil dibuat.' },
    });
  };

  const ringkasanJumlah =
    jumlahSoal.trim() && Number(jumlahSoal) > 0 ? Number(jumlahSoal) : 0;

  return (
    <div>
      <Link to="/sesi-game" className="wizard-back-link">
        ← Kembali ke sesi game
      </Link>
      <h1 className="wizard-header-title">
        {sesiAwal ? 'Edit sesi game' : 'Buat sesi game'}
      </h1>

      <form onSubmit={handleSubmit} className="wizard-stack" noValidate>
        <section className="card wizard-step-card">
          <h2 className="wizard-step-title">1 · Pilih materi</h2>
          <div className="form-grid-3">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="sesi-kelas">
                Kelas
              </label>
              <select
                id="sesi-kelas"
                className="form-input"
                value={kelas}
                onChange={(e) => {
                  setKelas(e.target.value);
                  setError('');
                }}
              >
                {opsiKelas.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="sesi-bab">
                Bab
              </label>
              <select
                id="sesi-bab"
                className="form-input"
                value={kuisId}
                onChange={(e) => handleGantiKuis(e.target.value)}
              >
                {daftarKuis.map((kuis) => (
                  <option key={kuis.id} value={kuis.id}>
                    {kuis.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="sesi-jumlah-soal">
                Jumlah soal
              </label>
              <input
                id="sesi-jumlah-soal"
                type="number"
                min={1}
                className="form-input"
                value={jumlahSoal}
                onChange={(e) => {
                  setJumlahSoal(e.target.value);
                  setError('');
                }}
              />
              <span className="wizard-field-hint">
                Tersedia {maksSoal} soal di kuis ini
              </span>
            </div>
          </div>
        </section>

        <section className="card wizard-step-card">
          <h2 className="wizard-step-title">2 · Pilih template game</h2>
          <div className="template-grid">
            {TEMPLATE_OPTIONS.map((item) => {
              const isSelected = template === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={item.disabled}
                  aria-disabled={item.disabled || undefined}
                  aria-pressed={isSelected}
                  className={`template-card ${isSelected ? 'selected' : ''} ${
                    item.disabled ? 'disabled' : ''
                  }`}
                  onClick={() => {
                    if (item.disabled) return;
                    setTemplate(item.id);
                    setError('');
                  }}
                >
                  <div>
                    <div className="template-card-header">
                      <span className="template-card-title">{item.title}</span>
                      <span className={`template-pill ${item.badgeClass}`}>
                        {item.badge}
                      </span>
                    </div>
                    <p
                      className="template-card-desc"
                      style={{ marginTop: '10px' }}
                    >
                      {item.description}
                    </p>
                  </div>
                  <div className="template-card-meta">{item.meta}</div>
                </button>
              );
            })}
          </div>
        </section>

        <section className="card wizard-step-card">
          <h2 className="wizard-step-title">3 · Mode permainan</h2>
          <div
            className="mode-options"
            role="radiogroup"
            aria-label="Mode permainan"
          >
            {MODE_OPTIONS.map((opsi) => {
              const isActive = mode === opsi.id;
              return (
                <button
                  key={opsi.id}
                  type="button"
                  role="radio"
                  aria-checked={isActive}
                  className={`mode-choice-btn ${isActive ? 'active' : ''}`}
                  onClick={() => {
                    setMode(opsi.id);
                    setError('');
                  }}
                >
                  {opsi.label}
                </button>
              );
            })}
          </div>
        </section>

        {error && (
          <p className="form-error" role="alert" style={{ marginBottom: 0 }}>
            {error}
          </p>
        )}

        <section className="wizard-bottom-bar" aria-live="polite">
          <div className="wizard-summary-text">
            Siap:{' '}
            <strong>
              {template} · mode {mode} · {ringkasanJumlah} soal{' '}
              {kuisDipilih ? kuisDipilih.nama : ''}
            </strong>
          </div>
          <button type="submit" className="btn-smartboard">
            {sesiAwal ? 'Simpan perubahan' : 'Tampilkan di smartboard'}
          </button>
        </section>
      </form>
    </div>
  );
}
