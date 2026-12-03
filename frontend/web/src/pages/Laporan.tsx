import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Kuis, Soal } from '@gameedu/types';
import Toast from '../components/Toast';
import {
  ambilSoalSulit,
  DAFTAR_KELAS_LAPORAN,
  DAFTAR_PERIODE_LAPORAN,
  hitungDataLaporan,
} from '../data/laporan';
import { bacaKuis } from '../lib/storage';

interface LaporanProps {
  daftarSoal: Soal[];
  daftarKuis?: Kuis[];
}

const LEVEL_CHART: ('C1' | 'C2' | 'C3' | 'C4' | 'C5')[] = [
  'C1',
  'C2',
  'C3',
  'C4',
  'C5',
];

function escapeCsv(nilai: string | number): string {
  const teks = String(nilai).replace(/"/g, '""');
  return `"${teks}"`;
}

export default function Laporan({
  daftarSoal,
  daftarKuis: daftarKuisProp,
}: LaporanProps) {
  const daftarKuis = useMemo(
    () => daftarKuisProp ?? bacaKuis(),
    [daftarKuisProp],
  );

  const [kelas, setKelas] = useState<string>(DAFTAR_KELAS_LAPORAN[0]);
  const [kuisId, setKuisId] = useState<string>('Semua');
  const [periode, setPeriode] = useState<string>(DAFTAR_PERIODE_LAPORAN[1]);
  const [toast, setToast] = useState<string | null>(null);

  const dataLaporan = useMemo(
    () => hitungDataLaporan(kelas, periode, kuisId, daftarKuis),
    [kelas, periode, kuisId, daftarKuis],
  );

  const soalSulit = useMemo(
    () => ambilSoalSulit(daftarSoal, kuisId, kelas),
    [daftarSoal, kuisId, kelas],
  );

  const kuisTerpilih = useMemo(
    () => daftarKuis.find((k) => k.id === kuisId),
    [daftarKuis, kuisId],
  );

  const akurasiHots = Math.round(
    (dataLaporan.akurasiBloom.C4 + dataLaporan.akurasiBloom.C5) / 2,
  );
  const hotsDiBawahTarget = akurasiHots < 60;

  const levelPertamaRendah = LEVEL_CHART.find(
    (lvl) => dataLaporan.akurasiBloom[lvl] < 60,
  );

  const judulChart = levelPertamaRendah
    ? levelPertamaRendah === 'C5'
      ? 'Akurasi perlu penguatan di level C5'
      : `Akurasi turun tajam mulai level ${levelPertamaRendah}`
    : 'Capaian level Bloom merata di semua level';

  const teksSaran = levelPertamaRendah
    ? `Saran: tambah 2–3 soal ${levelPertamaRendah} per sesi, dan pakai Territory Grid supaya soal analisis dikerjakan berdiskusi.`
    : 'Saran: pertahankan variasi soal C3–C5 dan manfaatkan mode Arena pada Territory Grid untuk tantangan kelompok.';

  const handleEksporExcel = () => {
    const baris: string[] = [
      [escapeCsv('Laporan Capaian Kelas GameEdu'), escapeCsv(`Kelas ${kelas}`), escapeCsv(periode)].join(','),
      '',
      [escapeCsv('Metrik'), escapeCsv('Nilai'), escapeCsv('Keterangan')].join(','),
      [escapeCsv('Sesi dimainkan'), escapeCsv(dataLaporan.sesiDimainkan), escapeCsv(`${dataLaporan.sesiPerMinggu} sesi per minggu`)].join(','),
      [escapeCsv('Rata-rata skor'), escapeCsv(dataLaporan.rataRataSkor), escapeCsv(dataLaporan.selisihSkor)].join(','),
      [escapeCsv('Partisipasi'), escapeCsv(`${dataLaporan.partisipasiPersen}%`), escapeCsv(`${dataLaporan.siswaAktif} dari ${dataLaporan.totalSiswa} siswa aktif`)].join(','),
      [escapeCsv('Akurasi soal HOTS'), escapeCsv(`${akurasiHots}%`), escapeCsv(hotsDiBawahTarget ? 'Di bawah target 60%' : 'Memenuhi target >= 60%')].join(','),
      '',
      [escapeCsv('Level Bloom'), escapeCsv('Akurasi')].join(','),
      ...LEVEL_CHART.map((lvl) =>
        [escapeCsv(lvl), escapeCsv(`${dataLaporan.akurasiBloom[lvl]}%`)].join(','),
      ),
      '',
      [escapeCsv('Siswa Perlu Perhatian'), escapeCsv('Catatan'), escapeCsv('Skor')].join(','),
      ...dataLaporan.siswaPerhatian.map((s) =>
        [escapeCsv(s.nama), escapeCsv(s.alasan), escapeCsv(s.skor ?? '-')].join(','),
      ),
      '',
      [escapeCsv('Soal Paling Sulit'), escapeCsv('Bloom'), escapeCsv('Benar'), escapeCsv('Pengecoh Terbanyak')].join(','),
      ...soalSulit.map((item) =>
        [
          escapeCsv(item.pertanyaan),
          escapeCsv(item.bloom),
          escapeCsv(`${item.persenBenar}%`),
          escapeCsv(item.pengecohTerbanyak),
        ].join(','),
      ),
    ];

    const blob = new Blob(['\uFEFF' + baris.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const tautan = document.createElement('a');
    tautan.href = url;
    tautan.download = `laporan-gameedu-${kelas.toLowerCase()}-${periode.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(tautan);
    tautan.click();
    document.body.removeChild(tautan);
    URL.revokeObjectURL(url);

    setToast('Laporan Excel (.csv) berhasil diunduh!');
  };

  const handleEksporPdf = () => {
    window.print();
  };

  return (
    <div className="laporan-page">
      <header className="laporan-header">
        <div>
          <h1 className="page-title">Laporan</h1>
          <p className="page-subtitle">
            Capaian kelas per level Bloom, dari semua sesi yang sudah selesai.
          </p>
        </div>

        <div className="laporan-export-actions no-print">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleEksporExcel}
          >
            Ekspor Excel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={handleEksporPdf}
          >
            Ekspor PDF
          </button>
        </div>
      </header>

      <section className="card laporan-filter-card" aria-label="Filter laporan">
        <div className="laporan-filter-group">
          <label className="form-label" htmlFor="filter-kelas">
            Kelas
          </label>
          <select
            id="filter-kelas"
            className="filter-select"
            value={kelas}
            onChange={(e) => setKelas(e.target.value)}
          >
            {DAFTAR_KELAS_LAPORAN.map((item) => (
              <option key={item} value={item}>
                Kelas {item}
              </option>
            ))}
          </select>
        </div>

        <div className="laporan-filter-group laporan-filter-kuis">
          <label className="form-label" htmlFor="filter-kuis">
            Kuis
          </label>
          <select
            id="filter-kuis"
            className="filter-select"
            value={kuisId}
            onChange={(e) => setKuisId(e.target.value)}
          >
            <option value="Semua">Semua kuis</option>
            {daftarKuis.map((kuis) => (
              <option key={kuis.id} value={kuis.id}>
                {kuis.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="laporan-filter-group">
          <label className="form-label" htmlFor="filter-periode">
            Periode
          </label>
          <select
            id="filter-periode"
            className="filter-select"
            value={periode}
            onChange={(e) => setPeriode(e.target.value)}
          >
            {DAFTAR_PERIODE_LAPORAN.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="stats-grid" aria-label="Ringkasan capaian kelas">
        <article className="card laporan-stat-card">
          <div className="stat-label">Sesi dimainkan</div>
          <div className="laporan-stat-value">{dataLaporan.sesiDimainkan}</div>
          <div className="stat-meta">{dataLaporan.sesiPerMinggu} sesi per minggu</div>
        </article>

        <article className="card laporan-stat-card">
          <div className="stat-label">Rata-rata skor</div>
          <div className="laporan-stat-value">{dataLaporan.rataRataSkor}</div>
          <div className="stat-footer-text" style={{ color: 'var(--mint-text)' }}>
            {dataLaporan.selisihSkor}
          </div>
        </article>

        <article className="card laporan-stat-card">
          <div className="stat-label">Partisipasi</div>
          <div className="laporan-stat-value">{dataLaporan.partisipasiPersen}%</div>
          <div className="stat-meta">
            {dataLaporan.siswaAktif} dari {dataLaporan.totalSiswa} siswa aktif
          </div>
        </article>

        <article className="card laporan-stat-card">
          <div className="stat-label">Akurasi soal HOTS</div>
          <div className="laporan-stat-value">{akurasiHots}%</div>
          <div
            className="stat-footer-text"
            style={{
              color: hotsDiBawahTarget ? 'var(--peach-text)' : 'var(--mint-text)',
            }}
          >
            {hotsDiBawahTarget
              ? 'Di bawah target 60%'
              : 'Memenuhi target ≥ 60%'}
          </div>
        </article>
      </section>

      <section className="laporan-middle-grid">
        <article className="card laporan-panel">
          <h2 className="laporan-panel-title">{judulChart}</h2>
          <p className="laporan-panel-subtitle">
            Persentase jawaban benar per level Bloom, Kelas {kelas}
            {kuisTerpilih ? ` · ${kuisTerpilih.nama}` : ''}, {periode}
          </p>

          <div
            className="bloom-chart"
            role="img"
            aria-label={`Grafik akurasi level Bloom kelas ${kelas} periode ${periode}`}
          >
            {LEVEL_CHART.map((lvl) => {
              const persen = dataLaporan.akurasiBloom[lvl];
              const rendah = persen < 60;
              return (
                <div key={lvl} className="bloom-bar-col">
                  <span className="bloom-bar-value">{persen}%</span>
                  <div className="bloom-bar-track">
                    <div
                      className={`bloom-bar-fill ${rendah ? 'is-low' : 'is-good'}`}
                      style={{ height: `${persen}%` }}
                    />
                  </div>
                  <span className="bloom-bar-label">{lvl}</span>
                </div>
              );
            })}
          </div>

          <div className="laporan-advice-box">{teksSaran}</div>
        </article>

        <article className="card laporan-panel">
          <h2 className="laporan-panel-title" style={{ marginBottom: '14px' }}>
            Siswa perlu perhatian
          </h2>

          <div className="siswa-perhatian-list">
            {dataLaporan.siswaPerhatian.map((siswa) => (
              <div key={siswa.id} className="siswa-perhatian-row">
                <div className="siswa-avatar" aria-hidden="true">
                  {siswa.inisial}
                </div>
                <div className="siswa-info">
                  <div className="siswa-nama">{siswa.nama}</div>
                  <div className="siswa-alasan">{siswa.alasan}</div>
                </div>
                <div
                  className={`siswa-skor ${siswa.skor === null ? 'is-empty' : ''}`}
                >
                  {siswa.skor ?? '—'}
                </div>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="card laporan-panel">
        <h2 className="laporan-panel-title" style={{ marginBottom: '12px' }}>
          Soal paling sulit
        </h2>

        {soalSulit.length === 0 ? (
          <div className="empty-state" style={{ padding: '28px 16px' }}>
            <div className="empty-state-title">
              Belum ada soal pada kuis ini
            </div>
            <p className="empty-state-desc">
              Tambahkan soal ke kuis{' '}
              {kuisTerpilih ? kuisTerpilih.nama : 'terpilih'} agar analisis
              tingkat kesulitan soal muncul di laporan.
            </p>
            <Link
              to="/bank-soal/tambah"
              state={kuisTerpilih ? { kuisId: kuisTerpilih.id } : undefined}
              className="btn-primary no-print"
            >
              + Tambah soal ke kuis
            </Link>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="laporan-soal-table">
              <thead>
                <tr>
                  <th>Soal</th>
                  <th style={{ width: '80px' }}>Bloom</th>
                  <th style={{ width: '84px' }}>Benar</th>
                  <th>Pengecoh terbanyak</th>
                  <th style={{ width: '110px' }} className="no-print" />
                </tr>
              </thead>
              <tbody>
                {soalSulit.map((item) => (
                  <tr key={item.id}>
                    <td className="laporan-soal-pertanyaan">
                      {item.pertanyaan}
                    </td>
                    <td>
                      <span className="badge badge-materi">{item.bloom}</span>
                    </td>
                    <td className="laporan-soal-benar">{item.persenBenar}%</td>
                    <td className="laporan-soal-pengecoh">
                      {item.pengecohTerbanyak}
                    </td>
                    <td className="no-print" style={{ textAlign: 'right' }}>
                      <Link
                        to={
                          item.soalId
                            ? `/bank-soal/edit/${item.soalId}`
                            : '/bank-soal'
                        }
                        className="section-link"
                      >
                        Tinjau soal
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
