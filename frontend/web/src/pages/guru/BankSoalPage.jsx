import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilDetailKuis,
  buatKuis,
  hapusKuis,
  hapusSoal,
  hapusSoalMassal,
  ubahKuis,
} from '../../services/api';
import KuisCard from '../../components/guru/KuisCard';
import SoalTable from '../../components/guru/SoalTable';
import ConfirmModal from '../../components/guru/ConfirmModal';
import KuisFormModal from '../../components/guru/KuisFormModal';
import ImporSoalModal from '../../components/guru/ImporSoalModal';
import ToastBanner from '../../components/guru/ToastBanner';
import '../../styles/kuis-soal.css';

function pilihKuisAwal(daftar, preferensiId) {
  if (preferensiId && daftar.some((k) => k.id === Number(preferensiId))) {
    return Number(preferensiId);
  }
  const kuisSiap = daftar.find((k) => k.status === 'siap');
  return (kuisSiap ?? daftar[0])?.id ?? null;
}

export default function BankSoalPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const stateNav = location.state;

  const [daftarKuis, setDaftarKuis] = useState([]);
  const [daftarKelasGuru, setDaftarKelasGuru] = useState([]);
  const [selectedKuisId, setSelectedKuisId] = useState(null);
  const [detailKuis, setDetailKuis] = useState(null);
  const [memuatDaftar, setMemuatDaftar] = useState(true);
  const [memuatDetail, setMemuatDetail] = useState(false);
  const [pesanError, setPesanError] = useState('');

  const [kataKunci, setKataKunci] = useState('');
  const [filterMapel, setFilterMapel] = useState('Semua');
  const [filterKelas, setFilterKelas] = useState('Semua');

  const [modalKuisTerbuka, setModalKuisTerbuka] = useState(false);
  const [modalImporTerbuka, setModalImporTerbuka] = useState(false);
  const [kuisDiedit, setKuisDiedit] = useState(null);
  const [errorModalKuis, setErrorModalKuis] = useState('');
  const [submittingKuis, setSubmittingKuis] = useState(false);

  const [kuisAkanDihapus, setKuisAkanDihapus] = useState(null);
  const [soalAkanDihapus, setSoalAkanDihapus] = useState(null);
  const [idsAkanDihapus, setIdsAkanDihapus] = useState(null);
  const [submittingHapus, setSubmittingHapus] = useState(false);

  const [pesanToast, setPesanToast] = useState('');

  useEffect(() => {
    if (stateNav?.toast || stateNav?.kuisId) {
      if (stateNav.toast) {
        setPesanToast(stateNav.toast);
      }
      if (stateNav.kuisId) {
        setSelectedKuisId(Number(stateNav.kuisId));
      }
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [stateNav, navigate, location.pathname]);

  const muatDaftarKuis = useCallback(async (preferensiId = null) => {
    setMemuatDaftar(true);
    setPesanError('');
    try {
      const daftar = await ambilDaftarKuis();
      const daftarAman = Array.isArray(daftar) ? daftar : [];
      setDaftarKuis(daftarAman);
      setSelectedKuisId((prev) =>
        pilihKuisAwal(daftarAman, preferensiId ?? prev),
      );
    } catch (err) {
      setPesanError(err.message || 'Gagal memuat daftar kuis.');
    } finally {
      setMemuatDaftar(false);
    }
  }, []);

  const muatDetailKuis = useCallback(async (kuisId) => {
    if (!kuisId) {
      setDetailKuis(null);
      return;
    }
    setMemuatDetail(true);
    try {
      const detail = await ambilDetailKuis(kuisId);
      setDetailKuis(detail);
    } catch (err) {
      setPesanError(err.message || 'Gagal memuat soal dalam kuis.');
      setDetailKuis(null);
    } finally {
      setMemuatDetail(false);
    }
  }, []);

  useEffect(() => {
    muatDaftarKuis(stateNav?.kuisId ?? null);
  }, [muatDaftarKuis]);

  useEffect(() => {
    muatDetailKuis(selectedKuisId);
  }, [selectedKuisId, muatDetailKuis]);

  useEffect(() => {
    ambilDaftarKelas()
      .then((hasil) => setDaftarKelasGuru(Array.isArray(hasil) ? hasil : []))
      .catch(() => setDaftarKelasGuru([]));
  }, []);

  const daftarMapel = useMemo(() => {
    const unik = Array.from(
      new Set(daftarKuis.map((k) => String(k.mapel || '').trim()).filter(Boolean)),
    );
    return ['Semua', ...unik];
  }, [daftarKuis]);

  const mapelAktif = daftarMapel.includes(filterMapel) ? filterMapel : 'Semua';

  const daftarKelasTab = useMemo(() => {
    const dariKelas = daftarKelasGuru.map((k) => String(k.nama || '').trim()).filter(Boolean);
    const dariKuis = daftarKuis.map((k) => String(k.kelas_sasaran || '').trim()).filter(Boolean);
    return ['Semua', ...Array.from(new Set([...dariKelas, ...dariKuis]))];
  }, [daftarKelasGuru, daftarKuis]);

  const kelasAktif = daftarKelasTab.includes(filterKelas) ? filterKelas : 'Semua';

  const kuisTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    return daftarKuis.filter((kuis) => {
      const cocokMapel =
        mapelAktif === 'Semua' || String(kuis.mapel || '').trim() === mapelAktif;
      if (!cocokMapel) return false;
      const cocokKelas =
        kelasAktif === 'Semua' || String(kuis.kelas_sasaran || '').trim() === kelasAktif;
      if (!cocokKelas) return false;
      if (!query) return true;

      return (
        String(kuis.judul || '').toLowerCase().includes(query) ||
        String(kuis.mapel || '').toLowerCase().includes(query) ||
        String(kuis.bab || '').toLowerCase().includes(query) ||
        String(kuis.kelas_sasaran || '').toLowerCase().includes(query)
      );
    });
  }, [daftarKuis, mapelAktif, kelasAktif, kataKunci]);

  const kuisTerpilih = useMemo(() => {
    if (kuisTersaring.length === 0) return null;
    return (
      kuisTersaring.find((k) => k.id === selectedKuisId) ?? kuisTersaring[0]
    );
  }, [kuisTersaring, selectedKuisId]);

  useEffect(() => {
    if (kuisTerpilih && kuisTerpilih.id !== selectedKuisId) {
      setSelectedKuisId(kuisTerpilih.id);
    }
  }, [kuisTerpilih, selectedKuisId]);

  const soalKuisTerpilih = useMemo(() => {
    if (!kuisTerpilih || !detailKuis || detailKuis.id !== kuisTerpilih.id) {
      return [];
    }
    return Array.isArray(detailKuis.soal) ? detailKuis.soal : [];
  }, [kuisTerpilih, detailKuis]);

  const bukaModalTambahKuis = () => {
    setKuisDiedit(null);
    setErrorModalKuis('');
    setModalKuisTerbuka(true);
  };

  const bukaModalEditKuis = (kuis) => {
    setKuisDiedit(kuis);
    setErrorModalKuis('');
    setModalKuisTerbuka(true);
  };

  const handleSimpanKuis = async (payload) => {
    setSubmittingKuis(true);
    setErrorModalKuis('');
    try {
      if (kuisDiedit) {
        const updated = await ubahKuis(kuisDiedit.id, payload);
        setModalKuisTerbuka(false);
        setPesanToast('Kuis berhasil diperbarui.');
        await muatDaftarKuis(updated.id);
        await muatDetailKuis(updated.id);
      } else {
        const created = await buatKuis(payload);
        setModalKuisTerbuka(false);
        setPesanToast('Kuis baru berhasil disimpan.');
        await muatDaftarKuis(created.id);
      }
    } catch (err) {
      setErrorModalKuis(err.message || 'Gagal menyimpan kuis.');
    } finally {
      setSubmittingKuis(false);
    }
  };

  const handleKonfirmasiHapusKuis = async () => {
    if (!kuisAkanDihapus) return;
    setSubmittingHapus(true);
    try {
      await hapusKuis(kuisAkanDihapus.id);
      const idTerhapus = kuisAkanDihapus.id;
      setKuisAkanDihapus(null);
      setPesanToast('Kuis berhasil dihapus.');
      await muatDaftarKuis(selectedKuisId === idTerhapus ? null : selectedKuisId);
    } catch (err) {
      setPesanError(err.message || 'Gagal menghapus kuis.');
      setKuisAkanDihapus(null);
    } finally {
      setSubmittingHapus(false);
    }
  };

  const handleKonfirmasiHapusSoal = async () => {
    if (!soalAkanDihapus) return;
    setSubmittingHapus(true);
    try {
      await hapusSoal(soalAkanDihapus.id);
      setSoalAkanDihapus(null);
      setPesanToast('Soal berhasil dihapus.');
      await muatDaftarKuis(selectedKuisId);
      await muatDetailKuis(selectedKuisId);
    } catch (err) {
      setPesanError(err.message || 'Gagal menghapus soal.');
      setSoalAkanDihapus(null);
    } finally {
      setSubmittingHapus(false);
    }
  };

  const handleKonfirmasiHapusMassal = async () => {
    if (!idsAkanDihapus?.length) return;
    setSubmittingHapus(true);
    setPesanError('');
    try {
      const hasil = await hapusSoalMassal(idsAkanDihapus);
      setPesanToast(`${hasil.jumlah} soal berhasil dihapus.`);
      setIdsAkanDihapus(null);
      await muatDaftarKuis(selectedKuisId);
      await muatDetailKuis(selectedKuisId);
    } catch (err) {
      setPesanError(err.message || 'Gagal menghapus soal.');
      setIdsAkanDihapus(null);
    } finally {
      setSubmittingHapus(false);
    }
  };

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-page-header-card">
        <div>
          <h1 className="dolan-page-title">Bank soal</h1>
          <p className="dolan-page-subtitle">
            Kuis adalah kumpulan soal per bab. Semua perubahan langsung
            tersimpan di bank soal.
          </p>
        </div>

        <div className="dolan-header-actions">
          <Link to="/guru/soal/baru" className="dolan-btn-secondary">
            + Tambah soal
          </Link>
          <button type="button" className="dolan-btn-secondary" onClick={() => setModalImporTerbuka(true)}>
            Impor Excel
          </button>
          <button
            type="button"
            className="dolan-btn-primary"
            onClick={bukaModalTambahKuis}
          >
            + Kuis baru
          </button>
        </div>
      </section>

      <div className="dolan-kelas-tabs" role="tablist" aria-label="Pilih kelas">
        {daftarKelasTab.map((kelas) => {
          const jumlah = kelas === 'Semua'
            ? daftarKuis.length
            : daftarKuis.filter((k) => String(k.kelas_sasaran || '').trim() === kelas).length;
          return (
            <button
              key={kelas}
              type="button"
              role="tab"
              aria-selected={kelasAktif === kelas}
              className={`dolan-kelas-tab ${kelasAktif === kelas ? 'active' : ''}`}
              onClick={() => setFilterKelas(kelas)}
            >
              {kelas === 'Semua' ? 'Semua kelas' : kelas}
              <span className="dolan-kelas-tab-jumlah">{jumlah}</span>
            </button>
          );
        })}
      </div>

      {pesanError && (
        <div className="dolan-alert-error" role="alert">
          <span>{pesanError}</span>
          <button
            type="button"
            className="dolan-btn-secondary"
            onClick={() => muatDaftarKuis(selectedKuisId)}
          >
            Muat ulang
          </button>
        </div>
      )}

      <div className="dolan-filter-toolbar">
        <input
          type="search"
          className="dolan-search-input"
          placeholder="Cari judul kuis, mapel, atau bab..."
          value={kataKunci}
          onChange={(e) => setKataKunci(e.target.value)}
          aria-label="Cari judul kuis, mapel, atau bab"
        />

        <div
          className="dolan-filter-pills"
          role="group"
          aria-label="Filter mata pelajaran"
        >
          {daftarMapel.map((mapel) => (
            <button
              key={mapel}
              type="button"
              className={`dolan-filter-pill ${
                mapelAktif === mapel ? 'active' : ''
              }`}
              onClick={() => setFilterMapel(mapel)}
            >
              {mapel}
            </button>
          ))}
        </div>
      </div>

      {memuatDaftar ? (
        <section className="dolan-card dolan-section-card">
          <p className="dolan-muted-text">Memuat daftar kuis...</p>
        </section>
      ) : kuisTersaring.length === 0 ? (
        <section className="dolan-card dolan-section-card">
          <div className="dolan-empty-state">
            <div className="dolan-empty-title">
              {daftarKuis.length === 0
                ? 'Daftar kuis masih kosong'
                : 'Tidak ada kuis yang cocok dengan pencarian'}
            </div>
            <p className="dolan-empty-desc">
              {daftarKuis.length === 0
                ? 'Buat kuis baru untuk mulai menyusun bank soal Anda.'
                : 'Ubah kata kunci pencarian atau pilih filter mata pelajaran Semua.'}
            </p>
            {daftarKuis.length === 0 ? (
              <button
                type="button"
                className="dolan-btn-primary"
                onClick={bukaModalTambahKuis}
              >
                + Kuis baru
              </button>
            ) : (
              <button
                type="button"
                className="dolan-btn-secondary"
                onClick={() => {
                  setKataKunci('');
                  setFilterMapel('Semua');
                  setFilterKelas('Semua');
                }}
              >
                Reset Filter
              </button>
            )}
          </div>
        </section>
      ) : (
        <>
          <section className="dolan-quiz-grid" aria-label="Daftar kartu kuis">
            {kuisTersaring.map((kuis) => (
              <KuisCard
                key={kuis.id}
                kuis={kuis}
                isSelected={kuisTerpilih?.id === kuis.id}
                onSelect={setSelectedKuisId}
                onEdit={bukaModalEditKuis}
                onHapus={setKuisAkanDihapus}
              />
            ))}
          </section>

          <div className="dolan-bloom-legend" aria-label="Legenda Bloom">
            <span className="dolan-bloom-legend-item">
              <span className="dolan-bloom-dot dolan-bloom-c1c2" />
              <span>C1–C2</span>
            </span>
            <span className="dolan-bloom-legend-item">
              <span className="dolan-bloom-dot dolan-bloom-c3" />
              <span>C3</span>
            </span>
            <span className="dolan-bloom-legend-item">
              <span className="dolan-bloom-dot dolan-bloom-c4c6" />
              <span>C4–C6 (HOTS)</span>
            </span>
          </div>

          {kuisTerpilih && (
            <section
              className="dolan-card dolan-section-card"
              aria-label={`Soal dalam kuis ${kuisTerpilih.judul}`}
            >
              <div className="dolan-quiz-detail-header">
                <div>
                  <h2 className="dolan-section-title">
                    Soal dalam kuis: {kuisTerpilih.judul}
                  </h2>
                  <p className="dolan-quiz-detail-meta">
                    {kuisTerpilih.mapel} · {kuisTerpilih.bab} · Kelas{' '}
                    {kuisTerpilih.kelas_sasaran} · {soalKuisTerpilih.length}{' '}
                    soal
                  </p>
                </div>

                <div className="dolan-header-actions">
                  {soalKuisTerpilih.length > 0 ? (
                    <Link to={`/guru/sesi/baru?kuisId=${kuisTerpilih.id}`} state={{ kuisId: kuisTerpilih.id }} className="dolan-btn-mint">Pakai di sesi</Link>
                  ) : (
                    <span className="dolan-btn-mint" aria-disabled="true" style={{ opacity: 0.5, pointerEvents: 'none' }}>Belum ada soal</span>
                  )}
                  <Link
                    to={`/guru/soal/baru?kuisId=${kuisTerpilih.id}`}
                    state={{ kuisId: kuisTerpilih.id }}
                    className="dolan-btn-primary"
                  >
                    + Tambah soal ke kuis
                  </Link>
                </div>
              </div>

              {memuatDetail ? (
                <p className="dolan-muted-text">Memuat daftar soal...</p>
              ) : soalKuisTerpilih.length === 0 ? (
                <div className="dolan-empty-state">
                  <div className="dolan-empty-title">
                    Belum ada soal dalam kuis ini
                  </div>
                  <p className="dolan-empty-desc">
                    Tambahkan soal ke kuis {kuisTerpilih.judul} agar siap
                    dipakai di sesi game maupun latihan.
                  </p>
                  <Link
                    to={`/guru/soal/baru?kuisId=${kuisTerpilih.id}`}
                    state={{ kuisId: kuisTerpilih.id }}
                    className="dolan-btn-primary"
                  >
                    + Tambah soal ke kuis
                  </Link>
                </div>
              ) : (
                <SoalTable
                  soalList={soalKuisTerpilih}
                  kuisId={kuisTerpilih.id}
                  onHapus={setSoalAkanDihapus}
                  onHapusMassal={setIdsAkanDihapus}
                />
              )}
            </section>
          )}
        </>
      )}

      {modalKuisTerbuka && (
        <KuisFormModal
          kuisAwal={kuisDiedit}
          submitting={submittingKuis}
          apiError={errorModalKuis}
          onBatal={() => setModalKuisTerbuka(false)}
          onSimpan={handleSimpanKuis}
        />
      )}

      {modalImporTerbuka && (
        <ImporSoalModal
          daftarKuis={daftarKuis}
          kuisTerpilihId={kuisTerpilih?.id || selectedKuisId}
          onBatal={() => setModalImporTerbuka(false)}
          onSelesai={async (jumlah, kuisId) => {
            setModalImporTerbuka(false);
            setPesanToast(`${jumlah} soal berhasil diimpor.`);
            await muatDaftarKuis(kuisId);
            await muatDetailKuis(kuisId);
          }}
        />
      )}

      {kuisAkanDihapus && (
        <ConfirmModal
          title="Hapus kuis ini?"
          description="Kuis yang dihapus tidak dapat dikembalikan."
          itemTitle={kuisAkanDihapus.judul}
          itemMeta={`${kuisAkanDihapus.mapel} · ${kuisAkanDihapus.bab} · Kelas ${kuisAkanDihapus.kelas_sasaran}`}
          warningText={
            Number(kuisAkanDihapus.jumlah_soal ?? 0) > 0
              ? `Peringatan: Kuis ini masih memiliki ${kuisAkanDihapus.jumlah_soal} soal. Semua soal di dalamnya juga akan ikut terhapus.`
              : ''
          }
          confirmLabel="Hapus Kuis"
          submitting={submittingHapus}
          onBatal={() => setKuisAkanDihapus(null)}
          onKonfirmasi={handleKonfirmasiHapusKuis}
        />
      )}

      {soalAkanDihapus && (
        <ConfirmModal
          title="Hapus soal ini?"
          description="Soal beserta opsi jawabannya akan dihapus permanen."
          itemTitle={soalAkanDihapus.teks}
          confirmLabel="Hapus Soal"
          submitting={submittingHapus}
          onBatal={() => setSoalAkanDihapus(null)}
          onKonfirmasi={handleKonfirmasiHapusSoal}
        />
      )}

      {idsAkanDihapus && (
        <ConfirmModal
          title={`Hapus ${idsAkanDihapus.length} soal?`}
          description="Soal yang dipilih beserta opsi jawabannya akan dihapus permanen dan tidak bisa dikembalikan."
          itemTitle={kuisTerpilih ? `Kuis ${kuisTerpilih.judul}` : ''}
          confirmLabel={`Hapus ${idsAkanDihapus.length} Soal`}
          submitting={submittingHapus}
          onBatal={() => setIdsAkanDihapus(null)}
          onKonfirmasi={handleKonfirmasiHapusMassal}
        />
      )}

      {pesanToast && (
        <ToastBanner message={pesanToast} onClose={() => setPesanToast('')} />
      )}
    </div>
  );
}
