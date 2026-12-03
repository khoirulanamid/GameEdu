import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { LevelBloom } from '@gameedu/types';
import ConfirmDialog from '../components/ConfirmDialog';
import QuizCard, { formatKelasLabel } from '../components/QuizCard';
import Toast from '../components/Toast';
import { Kuis, kuisContoh, SoalDenganKuis } from '../data/kuis';
import { Soal } from '../data/soal';
import { bacaKuis, simpanKuis } from '../lib/storage';

interface SoalListProps {
  daftarSoal: Soal[];
  onHapusSoal: (id: string) => void;
  onResetSoal: () => void;
}

function pilihKuisAwal(daftar: Kuis[], preferensiId?: string): string | null {
  if (preferensiId && daftar.some((k) => k.id === preferensiId)) {
    return preferensiId;
  }
  const kuisSiap = daftar.find((k) => k.status === 'Siap');
  return (kuisSiap ?? daftar[0])?.id ?? null;
}

function getBloomBadgeClass(level: LevelBloom): string {
  if (level === 'C1' || level === 'C2') return 'badge-bloom-c1c2';
  if (level === 'C3') return 'badge-bloom-c3';
  return 'badge-bloom-c4c6';
}

interface ConfirmHapusKuisProps {
  kuis: Kuis;
  jumlahSoal: number;
  onBatal: () => void;
  onKonfirmasi: () => void;
}

function ConfirmHapusKuisDialog({
  kuis,
  jumlahSoal,
  onBatal,
  onKonfirmasi,
}: ConfirmHapusKuisProps) {
  useEffect(() => {
    const tutupDenganEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onBatal();
    };
    window.addEventListener('keydown', tutupDenganEscape);
    return () => window.removeEventListener('keydown', tutupDenganEscape);
  }, [onBatal]);

  return (
    <div
      className="modal-overlay"
      onClick={onBatal}
      role="dialog"
      aria-modal="true"
      aria-label="Konfirmasi hapus kuis"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">Hapus kuis ini?</h2>
        <p className="modal-desc">
          Kuis yang dihapus tidak bisa dikembalikan.
        </p>
        <div className="modal-soal">{kuis.nama}</div>
        <p className="modal-meta">
          {kuis.mapel} · {formatKelasLabel(kuis.kelas)} · {jumlahSoal} soal
        </p>
        {jumlahSoal > 0 && (
          <div className="modal-warning" role="alert">
            Peringatan: Kuis ini masih berisi {jumlahSoal} soal. Semua soal di
            dalam kuis ini juga akan ikut terhapus.
          </div>
        )}
        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onBatal}>
            Batal
          </button>
          <button
            type="button"
            className="btn-danger"
            onClick={onKonfirmasi}
            autoFocus
          >
            Hapus Kuis
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SoalList({
  daftarSoal,
  onHapusSoal,
  onResetSoal,
}: SoalListProps) {
  const location = useLocation();
  const stateKuisId = (location.state as { kuisId?: string } | null)?.kuisId;

  const [daftarKuis, setDaftarKuis] = useState<Kuis[]>(() => bacaKuis());
  const [kataKunci, setKataKunci] = useState('');
  const [filterMapel, setFilterMapel] = useState('Semua');
  const [selectedKuisId, setSelectedKuisId] = useState<string | null>(() =>
    pilihKuisAwal(bacaKuis(), stateKuisId),
  );
  const [soalAkanDihapus, setSoalAkanDihapus] = useState<Soal | null>(null);
  const [kuisAkanDihapus, setKuisAkanDihapus] = useState<Kuis | null>(null);
  const [pesanToast, setPesanToast] = useState<string | null>(null);

  useEffect(() => {
    if (stateKuisId && daftarKuis.some((k) => k.id === stateKuisId)) {
      setSelectedKuisId(stateKuisId);
    }
  }, [stateKuisId, daftarKuis]);

  const soalPerKuis = useMemo(() => {
    const peta: Record<string, SoalDenganKuis[]> = {};
    for (const kuis of daftarKuis) {
      peta[kuis.id] = [];
    }

    const fallbackKuis =
      daftarKuis.find((k) => k.status === 'Siap') ?? daftarKuis[0];

    for (const soalItem of daftarSoal as SoalDenganKuis[]) {
      if (soalItem.kuisId && peta[soalItem.kuisId]) {
        peta[soalItem.kuisId].push(soalItem);
        continue;
      }

      // Kompatibilitas data Milestone 1 yang belum memiliki kuisId:
      // cocokkan berdasarkan mapel + bab, lalu mapel saja, atau kuis pertama.
      const cocokBab = daftarKuis.find(
        (k) =>
          k.mapel.toLowerCase() === soalItem.mapel.toLowerCase() &&
          Boolean(soalItem.bab) &&
          k.nama.toLowerCase().includes((soalItem.bab ?? '').toLowerCase()),
      );
      const cocokMapel =
        cocokBab ??
        daftarKuis.find(
          (k) => k.mapel.toLowerCase() === soalItem.mapel.toLowerCase(),
        );
      const target = cocokMapel ?? fallbackKuis;
      if (target) {
        peta[target.id].push(soalItem);
      }
    }

    return peta;
  }, [daftarKuis, daftarSoal]);

  const daftarMapel = useMemo(() => {
    const unik = Array.from(
      new Set(daftarKuis.map((k) => k.mapel.trim()).filter(Boolean)),
    );
    return ['Semua', ...unik];
  }, [daftarKuis]);

  const mapelAktif = daftarMapel.includes(filterMapel) ? filterMapel : 'Semua';

  const kuisTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    return daftarKuis.filter((kuis) => {
      const cocokMapel =
        mapelAktif === 'Semua' || kuis.mapel.trim() === mapelAktif;
      if (!cocokMapel) return false;
      if (!query) return true;

      const soalKuis = soalPerKuis[kuis.id] ?? [];
      const cocokKuis =
        kuis.nama.toLowerCase().includes(query) ||
        kuis.mapel.toLowerCase().includes(query) ||
        (kuis.deskripsi ?? '').toLowerCase().includes(query);
      const cocokSoalDiKuis = soalKuis.some(
        (s) =>
          (s.bab ?? '').toLowerCase().includes(query) ||
          s.materi.toLowerCase().includes(query) ||
          s.pertanyaan.toLowerCase().includes(query),
      );

      return cocokKuis || cocokSoalDiKuis;
    });
  }, [daftarKuis, mapelAktif, kataKunci, soalPerKuis]);

  const kuisTerpilih = useMemo(() => {
    if (kuisTersaring.length === 0) return null;
    return (
      kuisTersaring.find((k) => k.id === selectedKuisId) ??
      kuisTersaring.find((k) => k.status === 'Siap') ??
      kuisTersaring[0]
    );
  }, [kuisTersaring, selectedKuisId]);

  const soalKuisTerpilih = useMemo(
    () => (kuisTerpilih ? soalPerKuis[kuisTerpilih.id] ?? [] : []),
    [kuisTerpilih, soalPerKuis],
  );

  const resetFilter = () => {
    setKataKunci('');
    setFilterMapel('Semua');
  };

  const handleMuatUlangContoh = () => {
    setDaftarKuis(kuisContoh);
    simpanKuis(kuisContoh);
    setSelectedKuisId(pilihKuisAwal(kuisContoh));
    if (daftarSoal.length === 0) {
      onResetSoal();
    }
    setPesanToast('Kuis contoh berhasil dimuat ulang.');
  };

  const handleKonfirmasiHapusKuis = () => {
    if (!kuisAkanDihapus) return;
    const soalDiKuis = soalPerKuis[kuisAkanDihapus.id] ?? [];
    const berikutnya = daftarKuis.filter((k) => k.id !== kuisAkanDihapus.id);

    setDaftarKuis(berikutnya);
    simpanKuis(berikutnya);
    for (const soal of soalDiKuis) {
      onHapusSoal(soal.id);
    }

    if (selectedKuisId === kuisAkanDihapus.id) {
      setSelectedKuisId(pilihKuisAwal(berikutnya));
    }

    setKuisAkanDihapus(null);
    setPesanToast(
      soalDiKuis.length > 0
        ? `Kuis dan ${soalDiKuis.length} soal di dalamnya berhasil dihapus.`
        : 'Kuis berhasil dihapus.',
    );
  };

  return (
    <div>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title">Bank soal</h1>
          <p className="page-subtitle">
            Kuis adalah kumpulan soal per bab. Satu kuis bisa dipakai di banyak
            sesi game.
          </p>
        </div>

        <div className="page-header-actions">
          <Link to="/bank-soal/tambah" className="btn-secondary">
            <span>+ Tambah soal</span>
          </Link>
          <Link to="/bank-soal/kuis-baru" className="btn-primary">
            <span>+ Kuis baru</span>
          </Link>
        </div>
      </section>

      <div className="filter-toolbar quiz-filter-toolbar">
        <input
          type="search"
          className="search-input"
          placeholder="Cari kuis atau bab..."
          value={kataKunci}
          onChange={(e) => setKataKunci(e.target.value)}
          aria-label="Cari kuis atau bab"
        />

        <div
          className="filter-pills quiz-filter-pills"
          role="group"
          aria-label="Filter mata pelajaran"
        >
          {daftarMapel.map((mapel) => (
            <button
              key={mapel}
              type="button"
              className={`filter-pill ${mapelAktif === mapel ? 'active' : ''}`}
              onClick={() => setFilterMapel(mapel)}
            >
              {mapel}
            </button>
          ))}
        </div>
      </div>

      {kuisTersaring.length === 0 ? (
        <section className="card table-card">
          <div className="empty-state">
            <div className="empty-state-title">
              {daftarKuis.length === 0
                ? 'Daftar kuis masih kosong'
                : 'Tidak ada kuis yang cocok dengan pencarian'}
            </div>
            <p className="empty-state-desc">
              {daftarKuis.length === 0
                ? 'Semua kuis telah dihapus. Buat kuis baru atau muat ulang kuis contoh.'
                : 'Coba ubah kata kunci pencarian atau pilih filter mata pelajaran Semua.'}
            </p>
            {daftarKuis.length === 0 ? (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={handleMuatUlangContoh}
                >
                  Muat Ulang Kuis Contoh
                </button>
                <Link to="/bank-soal/kuis-baru" className="btn-primary">
                  + Kuis baru
                </Link>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={resetFilter}
              >
                Reset Filter
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className="quiz-grid" aria-label="Daftar kartu kuis">
            {kuisTersaring.map((kuis) => (
              <QuizCard
                key={kuis.id}
                kuis={kuis}
                soalList={soalPerKuis[kuis.id] ?? []}
                isSelected={kuisTerpilih?.id === kuis.id}
                onSelect={setSelectedKuisId}
                onHapus={setKuisAkanDihapus}
              />
            ))}
          </section>

          <div className="bloom-legend" aria-label="Legenda distribusi Bloom">
            <span className="bloom-legend-item">
              <span className="bloom-dot bloom-c1c2" aria-hidden="true" />
              <span>C1–C2</span>
            </span>
            <span className="bloom-legend-item">
              <span className="bloom-dot bloom-c3" aria-hidden="true" />
              <span>C3</span>
            </span>
            <span className="bloom-legend-item">
              <span className="bloom-dot bloom-c4c6" aria-hidden="true" />
              <span>C4–C6 (HOTS)</span>
            </span>
          </div>

          {kuisTerpilih && (
            <section
              className="card table-card quiz-detail-card"
              aria-label={`Soal dalam kuis ${kuisTerpilih.nama}`}
            >
              <div className="quiz-detail-header">
                <div>
                  <h2 className="quiz-detail-title">
                    Soal dalam kuis: {kuisTerpilih.nama}
                  </h2>
                  <p className="quiz-detail-meta">
                    {kuisTerpilih.mapel} ·{' '}
                    {formatKelasLabel(kuisTerpilih.kelas)} ·{' '}
                    {soalKuisTerpilih.length} soal
                  </p>
                </div>

                <div className="quiz-detail-actions">
                  <Link
                    to="/sesi-game/baru"
                    state={{ kuisId: kuisTerpilih.id }}
                    className="btn-mint btn-mint-lg"
                  >
                    Pakai di sesi
                  </Link>
                  <Link
                    to="/bank-soal/tambah"
                    state={{ kuisId: kuisTerpilih.id }}
                    className="btn-primary"
                  >
                    <span>+ Tambah soal ke kuis</span>
                  </Link>
                </div>
              </div>

              {soalKuisTerpilih.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    Belum ada soal dalam kuis ini
                  </div>
                  <p className="empty-state-desc">
                    Tambahkan soal ke kuis {kuisTerpilih.nama} agar siap
                    dipakai di sesi game.
                  </p>
                  <Link
                    to="/bank-soal/tambah"
                    state={{ kuisId: kuisTerpilih.id }}
                    className="btn-primary"
                  >
                    <span>+ Tambah soal ke kuis</span>
                  </Link>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="soal-table quiz-soal-table">
                    <thead>
                      <tr>
                        <th style={{ width: '56px' }}>No</th>
                        <th>Soal</th>
                        <th style={{ width: '92px' }}>Bloom</th>
                        <th style={{ width: '148px' }}>Tipe</th>
                        <th style={{ width: '100px' }}>Durasi</th>
                        <th style={{ width: '124px' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {soalKuisTerpilih.map((soal, index) => (
                        <tr key={soal.id}>
                          <td className="quiz-soal-no">{index + 1}</td>
                          <td>
                            <div className="quiz-soal-text">
                              {soal.pertanyaan}
                            </div>
                          </td>
                          <td>
                            <span
                              className={`badge ${getBloomBadgeClass(soal.levelBloom)}`}
                            >
                              {soal.levelBloom}
                            </span>
                          </td>
                          <td className="quiz-soal-tipe">
                            {soal.tipeSoal ?? 'Pilihan ganda'}
                          </td>
                          <td className="quiz-soal-durasi">
                            {soal.durasiDetik ?? 30} dtk
                          </td>
                          <td>
                            <div className="quiz-table-aksi">
                              <Link
                                to={`/bank-soal/edit/${soal.id}`}
                                className="table-link-edit"
                                aria-label={`Edit soal nomor ${index + 1}`}
                              >
                                Edit
                              </Link>
                              <button
                                type="button"
                                className="table-link-delete"
                                onClick={() => setSoalAkanDihapus(soal)}
                                aria-label={`Hapus soal nomor ${index + 1}`}
                              >
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </>
      )}

      {soalAkanDihapus && (
        <ConfirmDialog
          soal={soalAkanDihapus}
          onBatal={() => setSoalAkanDihapus(null)}
          onKonfirmasi={() => {
            onHapusSoal(soalAkanDihapus.id);
            setSoalAkanDihapus(null);
            setPesanToast('Soal berhasil dihapus.');
          }}
        />
      )}

      {kuisAkanDihapus && (
        <ConfirmHapusKuisDialog
          kuis={kuisAkanDihapus}
          jumlahSoal={(soalPerKuis[kuisAkanDihapus.id] ?? []).length}
          onBatal={() => setKuisAkanDihapus(null)}
          onKonfirmasi={handleKonfirmasiHapusKuis}
        />
      )}

      {pesanToast && (
        <Toast message={pesanToast} onClose={() => setPesanToast(null)} />
      )}
    </div>
  );
}
