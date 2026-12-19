import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ambilDaftarKelas,
  ambilDaftarSiswa,
  buatKelas,
  hapusKelas,
  hapusSiswa,
  tambahSiswa,
  ambilQrGabung,
  ubahKelas,
  ubahSiswa,
} from '../../services/api.js';
import { TIM } from '../../theme/tokens.js';
import { QRCodeSVG } from 'qrcode.react';
import '../../styles/kelas-laporan.css';

const DAFTAR_TAHUN_AJARAN = [
  '2026/2027',
  '2025/2026',
  '2027/2028',
];

const KODE_TIM = ['A', 'B', 'C', 'D'];

function normalisasiKodeTim(raw) {
  const teks = String(raw ?? '').trim().toUpperCase();
  if (KODE_TIM.includes(teks)) return teks;
  const cocokNama = KODE_TIM.find(
    (kode) => TIM[kode]?.nama?.toLowerCase() === teks.toLowerCase(),
  );
  return cocokNama ?? 'A';
}

export default function KelasSiswaPage() {
  const [daftarKelas, setDaftarKelas] = useState([]);
  const [selectedKelasId, setSelectedKelasId] = useState(null);
  const [daftarSiswa, setDaftarSiswa] = useState([]);
  const [memuatKelas, setMemuatKelas] = useState(true);
  const [memuatSiswa, setMemuatSiswa] = useState(false);
  const [errorUmum, setErrorUmum] = useState('');

  // Form kelas (+ Kelas / Edit kelas)
  const [kelasFormMode, setKelasFormMode] = useState(null);
  const [namaKelasInput, setNamaKelasInput] = useState('');
  const [tahunAjaranInput, setTahunAjaranInput] = useState(
    DAFTAR_TAHUN_AJARAN[0],
  );
  const [errorKelas, setErrorKelas] = useState('');
  const [menyimpanKelas, setMenyimpanKelas] = useState(false);

  // Form siswa (+ Tambah siswa / Edit siswa)
  const [showSiswaForm, setShowSiswaForm] = useState(false);
  const [editingSiswaId, setEditingSiswaId] = useState(null);
  const [namaSiswaInput, setNamaSiswaInput] = useState('');
  const [nisInput, setNisInput] = useState('');
  const [timInput, setTimInput] = useState('A');
  const [errorSiswa, setErrorSiswa] = useState('');
  const [menyimpanSiswa, setMenyimpanSiswa] = useState(false);

  // Panel impor CSV
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [tampilQr, setTampilQr] = useState(false);
  const [qrBesar, setQrBesar] = useState(false);
  const [qrToken, setQrToken] = useState('');
  const [qrSisaDetik, setQrSisaDetik] = useState(0);
  const [qrError, setQrError] = useState('');

  async function muatQrGabung() {
    if (!kelasTerpilih) return;
    setQrError('');
    try {
      const data = await ambilQrGabung(kelasTerpilih.id);
      setQrToken(data.token);
      setQrSisaDetik(data.berlakuDetik || 300);
    } catch (err) {
      setQrToken('');
      setQrSisaDetik(0);
      setQrError(err instanceof Error ? err.message : 'Gagal membuat QR');
    }
  }

  useEffect(() => {
    if (!tampilQr || qrSisaDetik <= 0) return undefined;
    const timer = setInterval(() => setQrSisaDetik((d) => Math.max(0, d - 1)), 1000);
    return () => clearInterval(timer);
  }, [tampilQr, qrSisaDetik > 0]);
  const [csvText, setCsvText] = useState('');
  const [errorCsv, setErrorCsv] = useState('');
  const [mengimporCsv, setMengimporCsv] = useState(false);
  const fileInputRef = useRef(null);

  // Konfirmasi hapus & notifikasi
  const [kelasAkanDihapus, setKelasAkanDihapus] = useState(null);
  const [siswaAkanDihapus, setSiswaAkanDihapus] = useState(null);
  const [pesanStatus, setPesanStatus] = useState('');

  const muatDaftarKelas = async (pilihIdSetelahnya = null) => {
    setMemuatKelas(true);
    setErrorUmum('');
    try {
      const hasil = await ambilDaftarKelas();
      const daftar = Array.isArray(hasil) ? hasil : [];
      setDaftarKelas(daftar);
      if (pilihIdSetelahnya !== null) {
        setSelectedKelasId(pilihIdSetelahnya);
      } else if (daftar.length > 0) {
        setSelectedKelasId((prev) =>
          daftar.some((k) => k.id === prev) ? prev : daftar[0].id,
        );
      } else {
        setSelectedKelasId(null);
      }
    } catch (err) {
      setErrorUmum(err.message || 'Gagal memuat daftar kelas.');
    } finally {
      setMemuatKelas(false);
    }
  };

  const muatDaftarSiswa = async (kelasId) => {
    if (!kelasId) {
      setDaftarSiswa([]);
      return;
    }
    setMemuatSiswa(true);
    setErrorUmum('');
    try {
      const hasil = await ambilDaftarSiswa(kelasId);
      setDaftarSiswa(Array.isArray(hasil) ? hasil : []);
    } catch (err) {
      setErrorUmum(err.message || 'Gagal memuat daftar siswa.');
      setDaftarSiswa([]);
    } finally {
      setMemuatSiswa(false);
    }
  };

  useEffect(() => {
    muatDaftarKelas();
  }, []);

  useEffect(() => {
    if (!pesanStatus) return undefined;
    const timer = window.setTimeout(() => setPesanStatus(''), 4000);
    return () => window.clearTimeout(timer);
  }, [pesanStatus]);

  useEffect(() => {
    if (selectedKelasId) {
      muatDaftarSiswa(selectedKelasId);
    } else {
      setDaftarSiswa([]);
    }
  }, [selectedKelasId]);

  const kelasTerpilih = useMemo(() => {
    if (daftarKelas.length === 0) return null;
    return (
      daftarKelas.find((k) => k.id === selectedKelasId) ?? daftarKelas[0]
    );
  }, [daftarKelas, selectedKelasId]);

  // Handlers Kelas
  const bukaTambahKelas = () => {
    setKelasFormMode('tambah');
    setNamaKelasInput('');
    setTahunAjaranInput(DAFTAR_TAHUN_AJARAN[0]);
    setErrorKelas('');
  };

  const bukaEditKelas = () => {
    if (!kelasTerpilih) return;
    setKelasFormMode('edit');
    setNamaKelasInput(kelasTerpilih.nama);
    setTahunAjaranInput(kelasTerpilih.tahun_ajaran || DAFTAR_TAHUN_AJARAN[0]);
    setErrorKelas('');
  };

  const handleSimpanKelas = async (e) => {
    e.preventDefault();
    const namaBersih = namaKelasInput.trim();
    if (!namaBersih) {
      setErrorKelas('Nama kelas wajib diisi.');
      return;
    }

    setMenyimpanKelas(true);
    setErrorKelas('');
    try {
      if (kelasFormMode === 'edit' && kelasTerpilih) {
        const diperbarui = await ubahKelas(kelasTerpilih.id, {
          nama: namaBersih,
          tahun_ajaran: tahunAjaranInput,
        });
        setDaftarKelas((prev) =>
          prev.map((k) => (k.id === kelasTerpilih.id ? diperbarui : k)),
        );
        setKelasFormMode(null);
        setPesanStatus('Data kelas berhasil diperbarui.');
      } else {
        const baru = await buatKelas({
          nama: namaBersih,
          tahun_ajaran: tahunAjaranInput,
        });
        setDaftarKelas((prev) => [baru, ...prev]);
        setSelectedKelasId(baru.id);
        setKelasFormMode(null);
        setPesanStatus(`Kelas ${baru.nama} berhasil dibuat.`);
      }
    } catch (err) {
      setErrorKelas(err.message || 'Gagal menyimpan kelas.');
    } finally {
      setMenyimpanKelas(false);
    }
  };

  const handleKonfirmasiHapusKelas = async () => {
    if (!kelasAkanDihapus) return;
    const idTarget = kelasAkanDihapus.id;
    try {
      await hapusKelas(idTarget);
      const sisa = daftarKelas.filter((k) => k.id !== idTarget);
      setDaftarKelas(sisa);
      setSelectedKelasId(sisa[0]?.id ?? null);
      setKelasAkanDihapus(null);
      setPesanStatus('Kelas berhasil dihapus.');
    } catch (err) {
      setErrorUmum(err.message || 'Gagal menghapus kelas.');
      setKelasAkanDihapus(null);
    }
  };

  // Handlers Siswa
  const bukaTambahSiswa = () => {
    setEditingSiswaId(null);
    setNamaSiswaInput('');
    setNisInput('');
    setTimInput('A');
    setErrorSiswa('');
    setShowSiswaForm(true);
    setShowCsvPanel(false);
  };

  const bukaEditSiswa = (siswa) => {
    setEditingSiswaId(siswa.id);
    setNamaSiswaInput(siswa.nama);
    setNisInput(siswa.nis);
    setTimInput(normalisasiKodeTim(siswa.tim_default));
    setErrorSiswa('');
    setShowSiswaForm(true);
    setShowCsvPanel(false);
  };

  const handleBatalSiswa = () => {
    setShowSiswaForm(false);
    setEditingSiswaId(null);
    setNamaSiswaInput('');
    setNisInput('');
    setErrorSiswa('');
  };

  const handleSimpanSiswa = async (e) => {
    e.preventDefault();
    if (!kelasTerpilih) return;

    const namaBersih = namaSiswaInput.trim();
    const nisBersih = nisInput.trim();
    if (!namaBersih || !nisBersih) {
      setErrorSiswa('Nama siswa dan NIS wajib diisi.');
      return;
    }

    setMenyimpanSiswa(true);
    setErrorSiswa('');
    try {
      if (editingSiswaId) {
        const diperbarui = await ubahSiswa(editingSiswaId, {
          nama: namaBersih,
          nis: nisBersih,
          tim_default: timInput,
        });
        setDaftarSiswa((prev) =>
          prev.map((s) => (s.id === editingSiswaId ? diperbarui : s)),
        );
        setEditingSiswaId(null);
        setNamaSiswaInput('');
        setNisInput('');
        setShowSiswaForm(false);
        setPesanStatus('Data siswa berhasil diperbarui.');
      } else {
        const baru = await tambahSiswa(kelasTerpilih.id, {
          nama: namaBersih,
          nis: nisBersih,
          tim_default: timInput,
        });
        setDaftarSiswa((prev) => [...prev, baru]);
        setDaftarKelas((prev) =>
          prev.map((k) =>
            k.id === kelasTerpilih.id
              ? { ...k, jumlah_siswa: (k.jumlah_siswa ?? 0) + 1 }
              : k,
          ),
        );
        setNamaSiswaInput('');
        setNisInput('');
        setPesanStatus(`Siswa ${baru.nama} berhasil ditambahkan.`);
      }
    } catch (err) {
      setErrorSiswa(err.message || 'Gagal menyimpan data siswa.');
    } finally {
      setMenyimpanSiswa(false);
    }
  };

  const handleKonfirmasiHapusSiswa = async () => {
    if (!siswaAkanDihapus || !kelasTerpilih) return;
    const targetId = siswaAkanDihapus.id;
    try {
      await hapusSiswa(targetId);
      setDaftarSiswa((prev) => prev.filter((s) => s.id !== targetId));
      setDaftarKelas((prev) =>
        prev.map((k) =>
          k.id === kelasTerpilih.id
            ? { ...k, jumlah_siswa: Math.max(0, (k.jumlah_siswa ?? 1) - 1) }
            : k,
        ),
      );
      if (editingSiswaId === targetId) {
        handleBatalSiswa();
      }
      setSiswaAkanDihapus(null);
      setPesanStatus('Siswa berhasil dihapus.');
    } catch (err) {
      setErrorUmum(err.message || 'Gagal menghapus siswa.');
      setSiswaAkanDihapus(null);
    }
  };

  const handleBagiTimAcak = async () => {
    if (!kelasTerpilih || daftarSiswa.length === 0) return;
    const urutanIds = daftarSiswa.map((s) => s.id);
    for (let i = urutanIds.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [urutanIds[i], urutanIds[j]] = [urutanIds[j], urutanIds[i]];
    }

    const offset = Math.floor(Math.random() * KODE_TIM.length);
    const petaTim = new Map();
    urutanIds.forEach((id, idx) => {
      petaTim.set(id, KODE_TIM[(idx + offset) % KODE_TIM.length]);
    });

    try {
      const diperbarui = await Promise.all(
        daftarSiswa.map((s) =>
          ubahSiswa(s.id, {
            nama: s.nama,
            nis: s.nis,
            tim_default: petaTim.get(s.id) ?? s.tim_default,
          }),
        ),
      );
      setDaftarSiswa(diperbarui);
      setPesanStatus(
        `Tim default ${diperbarui.length} siswa berhasil dibagi acak.`,
      );
    } catch (err) {
      setErrorUmum(err.message || 'Gagal membagikan tim secara acak.');
    }
  };

  // Handlers Impor CSV
  const handleFileCsv = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
      setErrorCsv('');
    };
    reader.readAsText(file);
  };

  const handleImporCsv = async (e) => {
    e.preventDefault();
    if (!kelasTerpilih) return;

    const baris = csvText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (baris.length === 0) {
      setErrorCsv('Masukkan data CSV atau pilih file .csv terlebih dahulu.');
      return;
    }

    const calonSiswa = [];
    baris.forEach((line, idx) => {
      const kolom = line.split(/[;,]/).map((col) => col.trim());
      if (kolom.length < 2) return;
      if (
        idx === 0 &&
        kolom[0].toLowerCase() === 'nama' &&
        kolom[1].toLowerCase() === 'nis'
      ) {
        return;
      }
      const [nama, nis, timRaw] = kolom;
      if (!nama || !nis) return;
      calonSiswa.push({
        nama,
        nis,
        tim_default: timRaw
          ? normalisasiKodeTim(timRaw)
          : KODE_TIM[calonSiswa.length % KODE_TIM.length],
      });
    });

    if (calonSiswa.length === 0) {
      setErrorCsv(
        'Format CSV tidak valid. Gunakan format: Nama, NIS, Tim (A/B/C/D, opsional).',
      );
      return;
    }

    setMengimporCsv(true);
    setErrorCsv('');
    let berhasil = 0;
    const gagal = [];

    for (const item of calonSiswa) {
      try {
        await tambahSiswa(kelasTerpilih.id, item);
        berhasil += 1;
      } catch (err) {
        gagal.push(`${item.nis} (${err.message})`);
      }
    }

    setMengimporCsv(false);
    await muatDaftarSiswa(kelasTerpilih.id);
    await muatDaftarKelas(kelasTerpilih.id);

    if (gagal.length > 0) {
      setErrorCsv(
        `${berhasil} siswa diimpor, ${gagal.length} gagal: ${gagal.join('; ')}`,
      );
    } else {
      setCsvText('');
      setShowCsvPanel(false);
      setPesanStatus(`${berhasil} siswa berhasil diimpor dari CSV.`);
    }
  };

  return (
    <div>
      <section className="kelas-page-header">
        <div>
          <h1 className="page-title">Kelas &amp; siswa</h1>
          <p className="page-subtitle">
            Siswa bergabung ke kelas dengan kode gabung. Tim default A–D dipakai
            otomatis di Rebut Sawah.
          </p>
        </div>
      </section>

      {errorUmum && (
        <p className="form-error" role="alert">
          {errorUmum}
        </p>
      )}

      {pesanStatus && (
        <div className="kelas-toast" role="status" aria-live="polite">
          <span className="kelas-toast-icon" aria-hidden="true">✓</span>
          <span>{pesanStatus}</span>
          <button type="button" onClick={() => setPesanStatus('')} aria-label="Tutup notifikasi">×</button>
        </div>
      )}

      {memuatKelas ? (
        <section className="card form-card">
          <p>Memuat daftar kelas...</p>
        </section>
      ) : daftarKelas.length === 0 && kelasFormMode === null ? (
        <section className="card table-card">
          <div className="empty-state">
            <div className="empty-state-title">Belum ada kelas terdaftar</div>
            <p className="empty-state-desc">
              Buat kelas baru agar siswa dapat bergabung menggunakan kode
              gabung.
            </p>
            <button
              type="button"
              className="btn-primary"
              onClick={bukaTambahKelas}
            >
              + Kelas
            </button>
          </div>
        </section>
      ) : (
        <div className="kelas-layout">
          <aside className="kelas-sidebar" aria-label="Daftar kelas saya">
            <div className="kelas-sidebar-header">
              <h2 className="kelas-sidebar-title">Kelas saya</h2>
              <button
                type="button"
                className="btn-primary btn-kelas-add"
                onClick={bukaTambahKelas}
              >
                + Kelas
              </button>
            </div>

            {kelasFormMode !== null && (
              <form
                onSubmit={handleSimpanKelas}
                className="card kelas-form-card"
                aria-label={
                  kelasFormMode === 'edit'
                    ? 'Form edit kelas'
                    : 'Form tambah kelas'
                }
              >
                <div className="form-field">
                  <label className="form-label" htmlFor="nama-kelas">
                    Nama kelas
                  </label>
                  <input
                    id="nama-kelas"
                    className="form-input"
                    value={namaKelasInput}
                    onChange={(e) => {
                      setNamaKelasInput(e.target.value);
                      setErrorKelas('');
                    }}
                    placeholder="Contoh: XI IPA 2"
                    autoFocus
                  />
                </div>

                <div className="form-field" style={{ marginBottom: '12px' }}>
                  <label className="form-label" htmlFor="tahun-ajaran">
                    Tahun ajaran
                  </label>
                  <select
                    id="tahun-ajaran"
                    className="form-input"
                    value={tahunAjaranInput}
                    onChange={(e) => setTahunAjaranInput(e.target.value)}
                  >
                    {DAFTAR_TAHUN_AJARAN.map((ta) => (
                      <option key={ta} value={ta}>
                        {ta}
                      </option>
                    ))}
                  </select>
                </div>

                {errorKelas && (
                  <p className="form-error" role="alert">
                    {errorKelas}
                  </p>
                )}

                <div className="kelas-form-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-sm-form"
                    onClick={() => setKelasFormMode(null)}
                    disabled={menyimpanKelas}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="btn-primary btn-sm-form"
                    disabled={menyimpanKelas}
                  >
                    {menyimpanKelas ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </form>
            )}

            <div className="kelas-list">
              {daftarKelas.map((kelas) => {
                const isSelected = kelasTerpilih?.id === kelas.id;
                const jumlah =
                  isSelected && !memuatSiswa
                    ? daftarSiswa.length
                    : (kelas.jumlah_siswa ?? 0);
                return (
                  <button
                    key={kelas.id}
                    type="button"
                    className={`card kelas-item-card ${
                      isSelected ? 'is-selected' : ''
                    }`}
                    onClick={() => setSelectedKelasId(kelas.id)}
                  >
                    <div className="kelas-item-top">
                      <span className="kelas-item-name">{kelas.nama}</span>
                      <span className="kelas-item-count">{jumlah} siswa</span>
                    </div>
                    <div className="kelas-item-code">
                      Kode gabung: <strong>{kelas.kode_gabung}</strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {kelasTerpilih && (
            <section
              className="card kelas-detail-card"
              aria-label={`Detail kelas ${kelasTerpilih.nama}`}
            >
              <div className="kelas-detail-header">
                <h2 className="kelas-detail-title">{kelasTerpilih.nama}</h2>
                <p className="kelas-detail-meta">
                  {daftarSiswa.length} siswa · kode gabung{' '}
                  <strong>{kelasTerpilih.kode_gabung}</strong> ·{' '}
                  {kelasTerpilih.tahun_ajaran}
                </p>

                <div className="kelas-detail-actions">
                  <button
                    type="button"
                    className="btn-secondary btn-kelas-action"
                    onClick={bukaEditKelas}
                  >
                    Edit kelas
                  </button>
                  <button
                    type="button"
                    className="btn-delete btn-kelas-action"
                    onClick={() => setKelasAkanDihapus(kelasTerpilih)}
                  >
                    Hapus kelas
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-kelas-action"
                    onClick={() => {
                      setShowCsvPanel((prev) => !prev);
                      setShowSiswaForm(false);
                      setErrorCsv('');
                    }}
                  >
                    Impor CSV
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-kelas-action"
                    onClick={() => { setTampilQr(true); setQrBesar(false); muatQrGabung(); }}
                  >
                    QR Gabung
                  </button>
                  <button
                    type="button"
                    className="btn-secondary btn-kelas-action"
                    onClick={handleBagiTimAcak}
                    disabled={daftarSiswa.length === 0}
                  >
                    Bagi tim acak
                  </button>
                  <button
                    type="button"
                    className="btn-primary btn-kelas-action-primary"
                    onClick={bukaTambahSiswa}
                  >
                    + Tambah siswa
                  </button>
                </div>
              </div>

              {showCsvPanel && (
                <form
                  onSubmit={handleImporCsv}
                  className="siswa-inline-form"
                  aria-label="Impor siswa dari CSV"
                >
                  <div className="csv-panel-header">
                    <div>
                      <div className="form-label">Impor siswa dari CSV</div>
                      <p className="csv-hint">
                        Format tiap baris: <code>Nama, NIS, Tim</code> (Tim
                        opsional: A, B, C, atau D).
                      </p>
                    </div>
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept=".csv,.txt"
                        onChange={handleFileCsv}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        className="btn-secondary btn-sm-form"
                        onClick={() => fileInputRef.current?.click()}
                      >
                        Pilih file CSV
                      </button>
                    </div>
                  </div>

                  <textarea
                    className="form-input form-textarea"
                    rows={3}
                    value={csvText}
                    onChange={(e) => {
                      setCsvText(e.target.value);
                      setErrorCsv('');
                    }}
                    placeholder={
                      'Contoh:\nBudi Santoso, 20261060, A\nSiti Aminah, 20261061, B'
                    }
                  />

                  {errorCsv && (
                    <p
                      className="form-error"
                      role="alert"
                      style={{ marginTop: '10px', marginBottom: 0 }}
                    >
                      {errorCsv}
                    </p>
                  )}

                  <div className="siswa-form-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-sm-form"
                      onClick={() => setShowCsvPanel(false)}
                      disabled={mengimporCsv}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="btn-primary btn-sm-form"
                      disabled={mengimporCsv}
                    >
                      {mengimporCsv ? 'Mengimpor...' : 'Impor siswa'}
                    </button>
                  </div>
                </form>
              )}

              {showSiswaForm && (
                <form
                  onSubmit={handleSimpanSiswa}
                  className="siswa-inline-form"
                  aria-label={
                    editingSiswaId ? 'Form edit siswa' : 'Form tambah siswa'
                  }
                >
                  <div className="siswa-form-grid">
                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor="nama-siswa">
                        Nama siswa
                      </label>
                      <input
                        id="nama-siswa"
                        className="form-input"
                        value={namaSiswaInput}
                        onChange={(e) => {
                          setNamaSiswaInput(e.target.value);
                          setErrorSiswa('');
                        }}
                        placeholder="Nama lengkap"
                      />
                    </div>

                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor="nis-siswa">
                        NIS
                      </label>
                      <input
                        id="nis-siswa"
                        className="form-input"
                        value={nisInput}
                        onChange={(e) => {
                          setNisInput(e.target.value);
                          setErrorSiswa('');
                        }}
                        placeholder="Nomor induk"
                      />
                    </div>

                    <div className="form-field" style={{ marginBottom: 0 }}>
                      <label className="form-label" htmlFor="tim-siswa">
                        Tim default
                      </label>
                      <select
                        id="tim-siswa"
                        className="form-input"
                        value={timInput}
                        onChange={(e) => setTimInput(e.target.value)}
                      >
                        {KODE_TIM.map((kode) => (
                          <option key={kode} value={kode}>
                            Tim {kode} · {TIM[kode]?.nama ?? kode}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {errorSiswa && (
                    <p
                      className="form-error"
                      role="alert"
                      style={{ marginTop: '12px', marginBottom: 0 }}
                    >
                      {errorSiswa}
                    </p>
                  )}

                  <div className="siswa-form-actions">
                    <button
                      type="button"
                      className="btn-secondary btn-sm-form"
                      onClick={handleBatalSiswa}
                      disabled={menyimpanSiswa}
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="btn-primary btn-sm-form"
                      disabled={menyimpanSiswa}
                    >
                      {menyimpanSiswa
                        ? 'Menyimpan...'
                        : editingSiswaId
                          ? 'Simpan perubahan'
                          : 'Simpan siswa'}
                    </button>
                  </div>
                </form>
              )}

              {memuatSiswa ? (
                <div className="empty-state">
                  <p>Memuat daftar siswa...</p>
                </div>
              ) : daftarSiswa.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-title">
                    Belum ada siswa di kelas {kelasTerpilih.nama}
                  </div>
                  <p className="empty-state-desc">
                    Tambahkan siswa secara manual atau impor daftar siswa dari
                    file CSV.
                  </p>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={bukaTambahSiswa}
                  >
                    + Tambah siswa
                  </button>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="soal-table siswa-table">
                    <thead>
                      <tr>
                        <th style={{ width: '52px' }}>No</th>
                        <th>Nama</th>
                        <th style={{ width: '120px' }}>NIS</th>
                        <th style={{ width: '150px' }}>Tim default</th>
                        <th style={{ width: '120px' }}>Akun</th>
                        <th style={{ width: '148px' }}>Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {daftarSiswa.map((siswa, index) => {
                        const kodeTim = normalisasiKodeTim(siswa.tim_default);
                        const infoTim = TIM[kodeTim] ?? {
                          nama: kodeTim,
                          bg: '#E2E8F0',
                          fg: '#1E293B',
                        };
                        const sudahLogin = Boolean(siswa.login_terakhir);
                        return (
                          <tr key={siswa.id}>
                            <td className="quiz-soal-no">{index + 1}</td>
                            <td className="siswa-name-cell">{siswa.nama}</td>
                            <td className="siswa-nis-cell">{siswa.nis}</td>
                            <td>
                              <span
                                className="badge"
                                style={{
                                  backgroundColor: infoTim.bg,
                                  color: infoTim.fg,
                                }}
                              >
                                {kodeTim} · {infoTim.nama}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`siswa-akun-status ${
                                  sudahLogin ? 'is-aktif' : 'is-belum-login'
                                }`}
                              >
                                {sudahLogin ? 'Aktif' : 'Belum login'}
                              </span>
                            </td>
                            <td>
                              <div className="aksi-buttons">
                                <button
                                  type="button"
                                  className="btn-quiz-edit btn-siswa-row"
                                  onClick={() => bukaEditSiswa(siswa)}
                                  aria-label={`Edit siswa ${siswa.nama}`}
                                >
                                  Edit
                                </button>
                                <button
                                  type="button"
                                  className="btn-delete btn-siswa-row"
                                  onClick={() => setSiswaAkanDihapus(siswa)}
                                  aria-label={`Hapus siswa ${siswa.nama}`}
                                >
                                  Hapus
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {kelasAkanDihapus && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus kelas"
          onClick={() => setKelasAkanDihapus(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Hapus kelas ini?</h2>
            <p className="modal-desc">
              Semua data siswa, sesi, dan riwayat jawaban di kelas ini akan
              ikut terhapus.
            </p>
            <div className="modal-soal">{kelasAkanDihapus.nama}</div>
            <p className="modal-meta">
              Kode gabung {kelasAkanDihapus.kode_gabung} ·{' '}
              {kelasAkanDihapus.tahun_ajaran}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setKelasAkanDihapus(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleKonfirmasiHapusKelas}
              >
                Hapus Kelas
              </button>
            </div>
          </div>
        </div>
      )}

      {siswaAkanDihapus && (
        <div
          className="modal-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Konfirmasi hapus siswa"
          onClick={() => setSiswaAkanDihapus(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">Hapus siswa ini?</h2>
            <p className="modal-desc">
              Data siswa yang dihapus dari kelas tidak bisa dikembalikan.
            </p>
            <div className="modal-soal">{siswaAkanDihapus.nama}</div>
            <p className="modal-meta">
              NIS {siswaAkanDihapus.nis} · Tim{' '}
              {TIM[normalisasiKodeTim(siswaAkanDihapus.tim_default)]?.nama ??
                siswaAkanDihapus.tim_default}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setSiswaAkanDihapus(null)}
              >
                Batal
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={handleKonfirmasiHapusSiswa}
              >
                Hapus Siswa
              </button>
            </div>
          </div>
        </div>
      )}

      {tampilQr && kelasTerpilih && (
        <div className="qr-gabung-latar" role="dialog" aria-label="QR gabung kelas" onClick={() => setTampilQr(false)}>
          <div className={qrBesar ? 'qr-gabung-kartu besar' : 'qr-gabung-kartu'} onClick={(e) => e.stopPropagation()}>
            <strong>Gabung kelas {kelasTerpilih.nama}</strong>
            <p>Scan pakai kamera HP. Isi nama dan NIS, langsung jadi siswa kelas ini.</p>
            {qrError && <p className="qr-gabung-error">{qrError}</p>}
            {qrToken && qrSisaDetik > 0 ? (
              <p className="qr-gabung-sisa">Berlaku {Math.floor(qrSisaDetik / 60)}:{String(qrSisaDetik % 60).padStart(2, '0')} lagi</p>
            ) : qrToken ? (
              <p className="qr-gabung-error">QR sudah kedaluwarsa.</p>
            ) : (
              <p>Membuat QR...</p>
            )}
            <button type="button" className="qr-gabung-qr" style={qrSisaDetik <= 0 ? { filter: 'blur(6px)', opacity: 0.5 } : undefined} onClick={() => setQrBesar((v) => !v)} aria-label="Perbesar atau perkecil QR">
              <QRCodeSVG value={`${import.meta.env.VITE_SISWA_URL || 'https://siswa.gameedu.my.id'}/?kelas=${kelasTerpilih.kode_gabung}&t=${qrToken}`} size={qrBesar ? 420 : 200} />
            </button>
            <small>Kode gabung {kelasTerpilih.kode_gabung} · ketuk QR untuk {qrBesar ? 'perkecil' : 'perbesar'}</small>
            {qrSisaDetik <= 0 && qrToken && (
              <button type="button" className="btn-primary" onClick={muatQrGabung}>Buat QR baru</button>
            )}
            <button type="button" className="btn-secondary" onClick={() => setTampilQr(false)}>Tutup</button>
          </div>
        </div>
      )}
    </div>
  );
}
