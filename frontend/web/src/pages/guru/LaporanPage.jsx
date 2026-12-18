import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  ambilLaporanKelas,
} from '../../services/api.js';
import '../../styles/kelas-laporan.css';

function pilihanPeriode() {
  const hasil = [{ nilai: '', label: 'Semua periode' }];
  const sekarang = new Date();
  for (let i = 0; i < 12; i += 1) {
    const tanggal = new Date(sekarang.getFullYear(), sekarang.getMonth() - i, 1);
    const nilai = `${tanggal.getFullYear()}-${String(tanggal.getMonth() + 1).padStart(2, '0')}`;
    const label = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(tanggal);
    hasil.push({ nilai, label });
  }
  return hasil;
}

function escapeCsv(nilai) {
  const teks = String(nilai ?? '').replace(/"/g, '""');
  return `"${teks}"`;
}

export default function LaporanPage() {
  const [daftarKelas, setDaftarKelas] = useState([]);
  const [daftarKuis, setDaftarKuis] = useState([]);
  const [kelasId, setKelasId] = useState('');
  const [kuisId, setKuisId] = useState('');
  const [periode, setPeriode] = useState('');
  const [laporan, setLaporan] = useState(null);
  const [memuat, setMemuat] = useState(true);
  const [error, setError] = useState('');
  const [pesanStatus, setPesanStatus] = useState('');

  useEffect(() => {
    let aktif = true;
    async function muatAwal() {
      setMemuat(true);
      setError('');
      try {
        const [kelasRes, kuisRes] = await Promise.all([
          ambilDaftarKelas(),
          ambilDaftarKuis().catch(() => []),
        ]);
        if (!aktif) return;
        const listKelas = Array.isArray(kelasRes) ? kelasRes : [];
        const listKuis = Array.isArray(kuisRes) ? kuisRes : [];
        setDaftarKelas(listKelas);
        setDaftarKuis(listKuis);
        if (listKelas.length > 0) {
          setKelasId(String(listKelas[0].id));
        } else {
          setMemuat(false);
        }
      } catch (err) {
        if (!aktif) return;
        setError(err.message || 'Gagal memuat data kelas untuk laporan.');
        setMemuat(false);
      }
    }
    muatAwal();
    return () => {
      aktif = false;
    };
  }, []);

  useEffect(() => {
    if (!kelasId) return;
    let aktif = true;
    async function muatRekap() {
      setMemuat(true);
      setError('');
      try {
        const hasil = await ambilLaporanKelas(
          kelasId,
          { kuisId, periode },
        );
        if (!aktif) return;
        setLaporan(hasil);
      } catch (err) {
        if (!aktif) return;
        setError(err.message || 'Gagal memuat rekap laporan kelas.');
        setLaporan(null);
      } finally {
        if (aktif) setMemuat(false);
      }
    }
    muatRekap();
    return () => {
      aktif = false;
    };
  }, [kelasId, kuisId, periode]);

  const ringkasan = laporan?.ringkasan ?? {
    total_sesi: 0,
    total_siswa: 0,
    siswa_aktif: 0,
    partisipasi_persen: 0,
    total_jawaban: 0,
    akurasi_persen: null,
    akurasi_hots: null,
    total_miskonsepsi: 0,
  };

  const perBloom = useMemo(() => {
    const daftar = laporan?.per_bloom ?? [];
    return daftar.filter(
      (item) => item.jumlah_jawaban > 0 || item.bloom !== 'C6',
    );
  }, [laporan]);

  const levelPertamaRendah = useMemo(
    () =>
      perBloom.find(
        (item) =>
          item.jumlah_jawaban > 0 &&
          item.persen_benar !== null &&
          item.persen_benar < 60,
      ),
    [perBloom],
  );

  const judulChart =
    ringkasan.total_jawaban === 0
      ? 'Belum ada data jawaban untuk kelas ini'
      : levelPertamaRendah
        ? levelPertamaRendah.bloom === 'C5' || levelPertamaRendah.bloom === 'C6'
          ? `Akurasi perlu penguatan di level ${levelPertamaRendah.bloom}`
          : `Akurasi turun tajam mulai level ${levelPertamaRendah.bloom}`
        : 'Capaian level Bloom merata di semua level';

  const teksSaran =
    ringkasan.total_jawaban === 0
      ? 'Jalankan sesi permainan atau latihan mandiri siswa agar grafik capaian Bloom terbentuk.'
      : levelPertamaRendah
        ? `Saran: tambah 2–3 soal ${levelPertamaRendah.bloom} per sesi, dan pakai Rebut Sawah supaya soal analisis dikerjakan berdiskusi.`
        : 'Saran: pertahankan variasi soal C3–C6 dan gunakan mode Arena pada Rebut Sawah untuk tantangan kelompok.';

  const hotsDiBawahTarget =
    ringkasan.akurasi_hots !== null && ringkasan.akurasi_hots < 60;

  const handleEksporExcel = () => {
    if (!laporan) return;
    const namaKelas = laporan.kelas?.nama ?? 'kelas';
    const baris = [
      [
        escapeCsv('Laporan Capaian Kelas DOLAN'),
        escapeCsv(namaKelas),
      ].join(','),
      '',
      [escapeCsv('Metrik'), escapeCsv('Nilai')].join(','),
      [escapeCsv('Sesi selesai'), escapeCsv(ringkasan.total_sesi)].join(','),
      [
        escapeCsv('Akurasi rata-rata'),
        escapeCsv(
          ringkasan.akurasi_persen !== null
            ? `${ringkasan.akurasi_persen}%`
            : '-',
        ),
      ].join(','),
      [
        escapeCsv('Partisipasi'),
        escapeCsv(
          `${ringkasan.partisipasi_persen}% (${ringkasan.siswa_aktif}/${ringkasan.total_siswa} siswa)`,
        ),
      ].join(','),
      [
        escapeCsv('Akurasi soal HOTS (C4-C6)'),
        escapeCsv(
          ringkasan.akurasi_hots !== null ? `${ringkasan.akurasi_hots}%` : '-',
        ),
      ].join(','),
      [
        escapeCsv('Pola yakin-tapi-salah (miskonsepsi)'),
        escapeCsv(ringkasan.total_miskonsepsi),
      ].join(','),
      '',
      [
        escapeCsv('Level Bloom'),
        escapeCsv('Persen Benar'),
        escapeCsv('Jumlah Jawaban'),
        escapeCsv('Miskonsepsi'),
      ].join(','),
      ...perBloom.map((b) =>
        [
          escapeCsv(b.bloom),
          escapeCsv(b.persen_benar !== null ? `${b.persen_benar}%` : '-'),
          escapeCsv(b.jumlah_jawaban),
          escapeCsv(b.jumlah_miskonsepsi),
        ].join(','),
      ),
      '',
      [
        escapeCsv('Siswa Perlu Perhatian'),
        escapeCsv('NIS'),
        escapeCsv('Jumlah Jawaban'),
        escapeCsv('Akurasi'),
      ].join(','),
      ...(laporan.siswa_perhatian ?? []).map((s) =>
        [
          escapeCsv(s.nama),
          escapeCsv(s.nis),
          escapeCsv(s.jumlah_jawaban),
          escapeCsv(s.akurasi_persen !== null ? `${s.akurasi_persen}%` : '-'),
        ].join(','),
      ),
      '',
      [
        escapeCsv('Soal Paling Sulit'),
        escapeCsv('Bloom'),
        escapeCsv('Benar'),
        escapeCsv('Miskonsepsi'),
        escapeCsv('Pengecoh Terbanyak'),
      ].join(','),
      ...(laporan.soal_sulit ?? []).map((item) =>
        [
          escapeCsv(item.teks),
          escapeCsv(item.bloom),
          escapeCsv(`${item.persen_benar}%`),
          escapeCsv(item.jumlah_miskonsepsi),
          escapeCsv(item.pengecoh_terbanyak ?? '-'),
        ].join(','),
      ),
    ];

    const blob = new Blob(['\uFEFF' + baris.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const tautan = document.createElement('a');
    tautan.href = url;
    tautan.download = `laporan-dolan-${namaKelas.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(tautan);
    tautan.click();
    document.body.removeChild(tautan);
    URL.revokeObjectURL(url);
    setPesanStatus('Laporan Excel (.csv) berhasil diunduh.');
  };

  return (
    <div className="laporan-page">
      <header className="laporan-header">
        <div>
          <h1 className="page-title">Laporan</h1>
          <p className="page-subtitle">
            Capaian kelas per level Bloom dan deteksi miskonsepsi dari data
            jawaban siswa.
          </p>
        </div>

        <div className="laporan-export-actions no-print">
          <button
            type="button"
            className="btn-secondary"
            onClick={handleEksporExcel}
            disabled={!laporan}
          >
            Ekspor Excel
          </button>
          <button
            type="button"
            className="btn-primary"
            onClick={() => window.print()}
            disabled={!laporan}
          >
            Ekspor PDF
          </button>
        </div>
      </header>

      {pesanStatus && (
        <div
          className="card"
          role="status"
          style={{
            padding: '12px 16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{pesanStatus}</span>
          <button
            type="button"
            className="btn-secondary btn-sm-form"
            onClick={() => setPesanStatus('')}
          >
            Tutup
          </button>
        </div>
      )}

      <section className="card laporan-filter-card" aria-label="Filter laporan">
        <div className="laporan-filter-group">
          <label className="form-label" htmlFor="laporan-kelas">
            Kelas
          </label>
          <select
            id="laporan-kelas"
            className="filter-select"
            value={kelasId}
            onChange={(e) => setKelasId(e.target.value)}
            disabled={daftarKelas.length === 0}
          >
            {daftarKelas.length === 0 ? (
              <option value="">Belum ada kelas</option>
            ) : (
              daftarKelas.map((k) => (
                <option key={k.id} value={String(k.id)}>
                  {k.nama}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="laporan-filter-group laporan-filter-kuis">
          <label className="form-label" htmlFor="laporan-kuis">
            Kuis
          </label>
          <select
            id="laporan-kuis"
            className="filter-select"
            value={kuisId}
            onChange={(e) => setKuisId(e.target.value)}
          >
            <option value="">Semua kuis</option>
            {daftarKuis.map((kuis) => (
              <option key={kuis.id} value={String(kuis.id)}>
                {kuis.judul ?? kuis.nama}
              </option>
            ))}
          </select>
        </div>

        <div className="laporan-filter-group">
          <label className="form-label" htmlFor="laporan-periode">Periode</label>
          <select id="laporan-periode" className="filter-select" value={periode} onChange={(e) => setPeriode(e.target.value)}>
            {pilihanPeriode().map((item) => <option key={item.nilai || 'semua'} value={item.nilai}>{item.label}</option>)}
          </select>
        </div>
      </section>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      {memuat ? (
        <section className="card laporan-panel">
          <p>Memuat rekap laporan kelas...</p>
        </section>
      ) : !laporan ? (
        <section className="card laporan-panel">
          <div className="empty-state">
            <div className="empty-state-title">Laporan belum tersedia</div>
            <p className="empty-state-desc">
              Buat kelas dan jalankan sesi kuis terlebih dahulu untuk melihat
              rekap capaian per level Bloom.
            </p>
          </div>
        </section>
      ) : (
        <>
          <section className="stats-grid" aria-label="Ringkasan capaian kelas">
            <article className="card laporan-stat-card">
              <div className="stat-label">Sesi selesai</div>
              <div className="laporan-stat-value">{ringkasan.total_sesi}</div>
              <div className="stat-meta">
                {ringkasan.total_jawaban} total jawaban tercatat
              </div>
            </article>

            <article className="card laporan-stat-card">
              <div className="stat-label">Akurasi rata-rata</div>
              <div className="laporan-stat-value">
                {ringkasan.akurasi_persen !== null
                  ? `${ringkasan.akurasi_persen}%`
                  : '—'}
              </div>
              <div className="stat-meta">
                {ringkasan.total_miskonsepsi} jawaban yakin-tapi-salah
              </div>
            </article>

            <article className="card laporan-stat-card">
              <div className="stat-label">Partisipasi</div>
              <div className="laporan-stat-value">
                {ringkasan.partisipasi_persen}%
              </div>
              <div className="stat-meta">
                {ringkasan.siswa_aktif} dari {ringkasan.total_siswa} siswa aktif
              </div>
            </article>

            <article className="card laporan-stat-card">
              <div className="stat-label">Akurasi soal HOTS</div>
              <div className="laporan-stat-value">
                {ringkasan.akurasi_hots !== null
                  ? `${ringkasan.akurasi_hots}%`
                  : '—'}
              </div>
              <div
                className="stat-footer-text"
                style={{
                  color: hotsDiBawahTarget
                    ? 'var(--peach-text)'
                    : 'var(--mint-text)',
                }}
              >
                {ringkasan.akurasi_hots === null
                  ? 'Belum ada data C4–C6'
                  : hotsDiBawahTarget
                    ? 'Di bawah target 60%'
                    : 'Memenuhi target ≥ 60%'}
              </div>
            </article>
          </section>

          <section className="laporan-middle-grid">
            <article className="card laporan-panel">
              <h2 className="laporan-panel-title">{judulChart}</h2>
              <p className="laporan-panel-subtitle">
                Persentase jawaban benar per level Bloom · {laporan.kelas.nama}
              </p>

              <div
                className="bloom-chart"
                role="img"
                aria-label={`Grafik akurasi level Bloom untuk ${laporan.kelas.nama}`}
              >
                {perBloom.map((item) => {
                  const persen = item.persen_benar ?? 0;
                  const rendah = item.jumlah_jawaban > 0 && persen < 60;
                  return (
                    <div key={item.bloom} className="bloom-bar-col">
                      <span className="bloom-bar-value">
                        {item.persen_benar !== null ? `${persen}%` : '—'}
                      </span>
                      <div className="bloom-bar-track">
                        <div
                          className={`bloom-bar-fill ${rendah ? 'is-low' : 'is-good'}`}
                          style={{ height: `${persen}%` }}
                          title={`${item.bloom}: ${item.jumlah_benar}/${item.jumlah_jawaban} benar (${item.jumlah_miskonsepsi} miskonsepsi)`}
                        />
                      </div>
                      <span className="bloom-bar-label">{item.bloom}</span>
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

              {(laporan.siswa_perhatian ?? []).length === 0 ? (
                <p className="laporan-panel-subtitle">
                  Semua siswa pada kelas ini memiliki akurasi ≥ 60%.
                </p>
              ) : (
                <div className="siswa-perhatian-list">
                  {laporan.siswa_perhatian.map((siswa) => {
                    const bagian = siswa.nama.trim().split(/\s+/);
                    const inisial =
                      bagian.length >= 2
                        ? `${bagian[0][0]}${bagian[1][0]}`.toUpperCase()
                        : siswa.nama.slice(0, 2).toUpperCase();
                    return (
                      <div key={siswa.id} className="siswa-perhatian-row">
                        <div className="siswa-avatar" aria-hidden="true">
                          {inisial}
                        </div>
                        <div className="siswa-info">
                          <div className="siswa-nama">{siswa.nama}</div>
                          <div className="siswa-alasan">
                            {siswa.jumlah_jawaban === 0
                              ? 'Belum ada jawaban tercatat pada sesi/latihan'
                              : `${siswa.jumlah_jawaban} jawaban · ${siswa.jumlah_miskonsepsi} miskonsepsi (yakin tapi salah)`}
                          </div>
                        </div>
                        <div
                          className={`siswa-skor ${
                            siswa.akurasi_persen === null ? 'is-empty' : ''
                          }`}
                        >
                          {siswa.akurasi_persen !== null
                            ? `${siswa.akurasi_persen}%`
                            : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </article>
          </section>

          {(laporan.miskonsepsi ?? []).length > 0 && (
            <section className="card laporan-panel">
              <h2 className="laporan-panel-title" style={{ marginBottom: '6px' }}>
                Pola miskonsepsi (yakin tapi salah)
              </h2>
              <p className="laporan-panel-subtitle" style={{ marginBottom: '12px' }}>
                Soal yang dijawab dengan keyakinan tinggi tetapi keliru saat
                latihan atau sesi kelas.
              </p>
              <div className="table-responsive">
                <table className="laporan-soal-table">
                  <thead>
                    <tr>
                      <th>Soal</th>
                      <th style={{ width: '80px' }}>Bloom</th>
                      <th style={{ width: '130px' }}>Yakin tapi salah</th>
                      <th style={{ width: '130px' }}>Total jawaban</th>
                    </tr>
                  </thead>
                  <tbody>
                    {laporan.miskonsepsi.map((item) => (
                      <tr key={item.soal_id}>
                        <td className="laporan-soal-pertanyaan">{item.teks}</td>
                        <td>
                          <span className="badge badge-materi">{item.bloom}</span>
                        </td>
                        <td className="laporan-soal-benar">
                          {item.jumlah_miskonsepsi} jawaban
                        </td>
                        <td>{item.jumlah_jawaban} jawaban</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          <section className="card laporan-panel">
            <h2 className="laporan-panel-title" style={{ marginBottom: '12px' }}>
              Soal paling sulit
            </h2>

            {(laporan.soal_sulit ?? []).length === 0 ? (
              <div className="empty-state" style={{ padding: '24px 16px' }}>
                <div className="empty-state-title">
                  Belum ada data jawaban soal
                </div>
                <p className="empty-state-desc">
                  Data soal paling sulit akan tampil setelah siswa menyelesaikan
                  sesi atau latihan.
                </p>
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
                    {laporan.soal_sulit.map((item) => (
                      <tr key={item.soal_id}>
                        <td className="laporan-soal-pertanyaan">{item.teks}</td>
                        <td>
                          <span className="badge badge-materi">{item.bloom}</span>
                        </td>
                        <td className="laporan-soal-benar">
                          {item.persen_benar}%
                        </td>
                        <td className="laporan-soal-pengecoh">
                          {item.pengecoh_terbanyak ?? '—'}
                        </td>
                        <td className="no-print" style={{ textAlign: 'right' }}>
                          <Link to="/guru/bank-soal" className="section-link">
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
        </>
      )}
    </div>
  );
}
