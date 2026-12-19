import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ambilDaftarKuis, ambilDetailKuis } from '../../services/api';
import StatCard from '../../components/guru/StatCard';
import StatusBadge from '../../components/guru/StatusBadge';
import BloomBadge from '../../components/guru/BloomBadge';
import '../../styles/kuis-soal.css';

const LABEL_KESULITAN = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

export default function BerandaPage() {
  const [daftarKuis, setDaftarKuis] = useState([]);
  const [kuisTerbaruDetail, setKuisTerbaruDetail] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [pesanError, setPesanError] = useState('');

  const muatRingkasan = useCallback(async () => {
    setMemuat(true);
    setPesanError('');
    try {
      const daftar = await ambilDaftarKuis();
      const daftarAman = Array.isArray(daftar) ? daftar : [];
      setDaftarKuis(daftarAman);

      const kuisDenganSoal =
        daftarAman.find((k) => Number(k.jumlah_soal ?? 0) > 0) ?? daftarAman[0];

      if (kuisDenganSoal) {
        const detail = await ambilDetailKuis(kuisDenganSoal.id);
        setKuisTerbaruDetail(detail);
      } else {
        setKuisTerbaruDetail(null);
      }
    } catch (err) {
      setPesanError(err.message || 'Gagal memuat ringkasan kuis.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muatRingkasan();
  }, [muatRingkasan]);

  const ringkasan = useMemo(() => {
    let totalSoal = 0;
    let totalSiap = 0;
    let totalHots = 0;
    let mudah = 0;
    let sedang = 0;
    let sulit = 0;
    const mapelUnik = new Set();

    for (const kuis of daftarKuis) {
      totalSoal += Number(kuis.jumlah_soal ?? 0);
      if (kuis.status === 'siap') totalSiap += 1;
      if (kuis.mapel) mapelUnik.add(kuis.mapel.trim());
      totalHots += Number(kuis.sebaran_bloom?.c4_c6 ?? 0);
      mudah += Number(kuis.sebaran_kesulitan?.mudah ?? 0);
      sedang += Number(kuis.sebaran_kesulitan?.sedang ?? 0);
      sulit += Number(kuis.sebaran_kesulitan?.sulit ?? 0);
    }

    const totalDraf = daftarKuis.length - totalSiap;
    return {
      totalKuis: daftarKuis.length,
      totalSoal,
      totalSiap,
      totalDraf,
      jumlahMapel: mapelUnik.size,
      totalHots,
      mudah,
      sedang,
      sulit,
    };
  }, [daftarKuis]);

  const soalTerbaru = useMemo(() => {
    const soalList = kuisTerbaruDetail?.soal;
    if (!Array.isArray(soalList)) return [];
    return soalList.slice(0, 4);
  }, [kuisTerbaruDetail]);

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-hero-banner">
        <div className="dolan-hero-copy">
          <h1 className="dolan-hero-title">Ubah materi jadi arena kelas</h1>
          <p className="dolan-hero-desc">
            Kelola kuis dan bank soalmu, siapkan sesi
            interaktif di smartboard, dan pantau sebaran level Bloom secara
            langsung.
          </p>
          <div className="dolan-hero-actions">
            <Link to="/guru/bank-soal" className="dolan-btn-primary">
              Buka Bank Soal →
            </Link>
            <Link to="/guru/soal/baru" className="dolan-btn-secondary">
              + Tambah Soal
            </Link>
          </div>
        </div>
      </section>

      {pesanError && (
        <div className="dolan-alert-error" role="alert">
          <span>{pesanError}</span>
          <button
            type="button"
            className="dolan-btn-secondary"
            onClick={muatRingkasan}
          >
            Coba lagi
          </button>
        </div>
      )}

      <section className="dolan-stats-grid" aria-label="Ringkasan kuis">
        <StatCard
          label="Total Kuis"
          value={memuat ? '...' : `${ringkasan.totalKuis} kuis`}
          meta={`${ringkasan.totalSiap} siap · ${ringkasan.totalDraf} draf`}
          footer={
            ringkasan.totalSiap > 0
              ? `${ringkasan.totalSiap} kuis siap dimainkan`
              : 'Belum ada kuis berstatus siap'
          }
          progress={
            ringkasan.totalKuis > 0
              ? Math.round((ringkasan.totalSiap / ringkasan.totalKuis) * 100)
              : 0
          }
          iconBg="#E0E7FF"
          iconColor="#3730A3"
          fillColor="#4F46E5"
          footerColor="#3730A3"
          icon="K"
        />

        <StatCard
          label="Total Bank Soal"
          value={memuat ? '...' : `${ringkasan.totalSoal} soal`}
          meta={`Tersebar di ${ringkasan.jumlahMapel} mata pelajaran`}
          footer="Siap dipakai untuk kuis"
          progress={Math.min(100, ringkasan.totalSoal * 5)}
          iconBg="#FFEDD5"
          iconColor="#9A3412"
          fillColor="#EA580C"
          footerColor="#9A3412"
          icon="S"
        />

        <StatCard
          label="Soal HOTS (C4–C6)"
          value={memuat ? '...' : `${ringkasan.totalHots} soal`}
          meta="Analisis, evaluasi, dan mencipta"
          footer={
            ringkasan.totalSoal > 0
              ? `${Math.round((ringkasan.totalHots / ringkasan.totalSoal) * 100)}% dari total soal`
              : 'Belum ada soal'
          }
          progress={
            ringkasan.totalSoal > 0
              ? Math.round((ringkasan.totalHots / ringkasan.totalSoal) * 100)
              : 0
          }
          iconBg="#CCFBF1"
          iconColor="#115E59"
          fillColor="#0D9488"
          footerColor="#115E59"
          icon="H"
        />

        <StatCard
          label="Sebaran Kesulitan"
          value={
            memuat
              ? '...'
              : `${ringkasan.mudah} / ${ringkasan.sedang} / ${ringkasan.sulit}`
          }
          meta="Mudah · Sedang · Sulit"
          footer="Siap dipakai untuk sesi kelas"
          progress={ringkasan.totalSoal > 0 ? 100 : 0}
          iconBg="#F3E8FF"
          iconColor="#6B21A8"
          fillColor="#7C3AED"
          footerColor="#6B21A8"
          icon="%"
        />
      </section>

      <section className="dolan-beranda-grid">
        <article className="dolan-card dolan-section-card">
          <div className="dolan-section-header">
            <h2 className="dolan-section-title">Ringkasan kuis</h2>
            <Link to="/guru/bank-soal" className="dolan-section-link">
              Lihat semua ({ringkasan.totalKuis})
            </Link>
          </div>

          {memuat ? (
            <p className="dolan-muted-text">Memuat ringkasan kuis...</p>
          ) : daftarKuis.length === 0 ? (
            <div className="dolan-empty-state">
              <div className="dolan-empty-title">Belum ada kuis tersimpan</div>
              <p className="dolan-empty-desc">
                Buat kuis pertama Anda di halaman Bank Soal untuk mulai
                mengisi pertanyaan.
              </p>
              <Link to="/guru/bank-soal" className="dolan-btn-primary">
                Buka Bank Soal
              </Link>
            </div>
          ) : (
            <div className="dolan-list-stack">
              {daftarKuis.slice(0, 5).map((kuis) => (
                <div key={kuis.id} className="dolan-list-row">
                  <div>
                    <div className="dolan-list-row-title">{kuis.judul}</div>
                    <div className="dolan-list-row-meta">
                      {kuis.mapel} · {kuis.bab} · Kelas {kuis.kelas_sasaran} ·{' '}
                      {kuis.jumlah_soal} soal
                    </div>
                  </div>
                  <div className="dolan-list-row-actions">
                    <StatusBadge status={kuis.status} />
                    <Link
                      to="/guru/bank-soal"
                      state={{ kuisId: kuis.id }}
                      className="dolan-btn-outline-sm"
                    >
                      Kelola
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="dolan-card dolan-section-card">
          <div className="dolan-section-header">
            <h2 className="dolan-section-title">
              Soal dalam kuis:{' '}
              {kuisTerbaruDetail ? kuisTerbaruDetail.judul : '-'}
            </h2>
            {kuisTerbaruDetail && (
              <Link
                to="/guru/bank-soal"
                state={{ kuisId: kuisTerbaruDetail.id }}
                className="dolan-section-link"
              >
                Kelola kuis
              </Link>
            )}
          </div>

          {memuat ? (
            <p className="dolan-muted-text">Memuat daftar soal...</p>
          ) : soalTerbaru.length === 0 ? (
            <div className="dolan-empty-state">
              <div className="dolan-empty-title">Belum ada soal ditampilkan</div>
              <p className="dolan-empty-desc">
                Tambahkan soal ke salah satu kuis agar langsung muncul di sini.
              </p>
              <Link to="/guru/soal/baru" className="dolan-btn-primary">
                + Tambah soal
              </Link>
            </div>
          ) : (
            <div className="dolan-list-stack">
              {soalTerbaru.map((soal) => (
                <div key={soal.id} className="dolan-list-row">
                  <div>
                    <div className="dolan-list-row-title">{soal.teks}</div>
                    <div className="dolan-list-row-meta">
                      {LABEL_KESULITAN[soal.kesulitan] ?? soal.kesulitan} ·{' '}
                      {soal.durasi_detik} dtk
                    </div>
                  </div>
                  <div className="dolan-list-row-actions">
                    <BloomBadge bloom={soal.bloom} />
                    <Link
                      to={`/guru/soal/${soal.id}/edit?kuisId=${soal.kuis_id}`}
                      state={{ soal, kuisId: soal.kuis_id }}
                      className="dolan-btn-outline-sm"
                    >
                      Edit
                    </Link>
                  </div>
                </div>
              ))}
              {kuisTerbaruDetail?.soal?.length > soalTerbaru.length && (
                <p className="dolan-muted-text">Menampilkan {soalTerbaru.length} dari {kuisTerbaruDetail.soal.length} soal. Sisanya ada di Bank Soal.</p>
              )}
            </div>
          )}
        </article>
      </section>
    </div>
  );
}
