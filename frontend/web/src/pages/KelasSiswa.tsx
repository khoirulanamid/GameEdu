import { useMemo, useRef, useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';
import {
  buatKodeKelas,
  DAFTAR_TAHUN_AJARAN,
  DAFTAR_TIM,
  Kelas,
  kelasContoh,
  Siswa,
  siswaContoh,
  TimDefault,
} from '../data/kelas';
import { bacaKelas, bacaSiswa, simpanKelas, simpanSiswa } from '../lib/storage';

function getTimBadgeClass(tim: TimDefault): string {
  if (tim === 'Ogan') return 'badge-tim-ogan';
  if (tim === 'Lematang') return 'badge-tim-lematang';
  if (tim === 'Musi') return 'badge-tim-musi';
  return 'badge-tim-komering';
}

function normalisasiTim(raw: string): TimDefault {
  const cocok = DAFTAR_TIM.find(
    (t) => t.toLowerCase() === raw.trim().toLowerCase(),
  );
  return cocok ?? DAFTAR_TIM[0];
}

export default function KelasSiswa() {
  const [daftarKelas, setDaftarKelas] = useState<Kelas[]>(() => bacaKelas());
  const [daftarSiswa, setDaftarSiswa] = useState<Siswa[]>(() => bacaSiswa());
  const [selectedKelasId, setSelectedKelasId] = useState<string>(
    () => bacaKelas()[0]?.id ?? '',
  );

  // Form inline Kelas (+ Kelas / Edit kelas)
  const [kelasFormMode, setKelasFormMode] = useState<'tambah' | 'edit' | null>(
    null,
  );
  const [namaKelasInput, setNamaKelasInput] = useState('');
  const [tahunAjaranInput, setTahunAjaranInput] = useState(
    DAFTAR_TAHUN_AJARAN[0],
  );
  const [errorKelas, setErrorKelas] = useState('');

  // Form inline Siswa (+ Tambah siswa / Edit siswa)
  const [showSiswaForm, setShowSiswaForm] = useState(true);
  const [editingSiswaId, setEditingSiswaId] = useState<string | null>(null);
  const [namaSiswaInput, setNamaSiswaInput] = useState('');
  const [nisInput, setNisInput] = useState('');
  const [timInput, setTimInput] = useState<TimDefault>('Komering');
  const [errorSiswa, setErrorSiswa] = useState('');

  // Panel Impor CSV
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [errorCsv, setErrorCsv] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Konfirmasi hapus & toast
  const [siswaAkanDihapus, setSiswaAkanDihapus] = useState<Siswa | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const kelasTerpilih = useMemo(() => {
    if (daftarKelas.length === 0) return null;
    return (
      daftarKelas.find((k) => k.id === selectedKelasId) ?? daftarKelas[0]
    );
  }, [daftarKelas, selectedKelasId]);

  const jumlahSiswaPerKelas = useMemo(() => {
    const peta: Record<string, number> = {};
    for (const s of daftarSiswa) {
      peta[s.kelasId] = (peta[s.kelasId] ?? 0) + 1;
    }
    return peta;
  }, [daftarSiswa]);

  const siswaKelasTerpilih = useMemo(() => {
    if (!kelasTerpilih) return [];
    return daftarSiswa.filter((s) => s.kelasId === kelasTerpilih.id);
  }, [daftarSiswa, kelasTerpilih]);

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
    setTahunAjaranInput(kelasTerpilih.tahunAjaran);
    setErrorKelas('');
  };

  const handleSimpanKelas = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const namaBersih = namaKelasInput.trim();
    if (!namaBersih) {
      setErrorKelas('Nama kelas wajib diisi.');
      return;
    }

    if (kelasFormMode === 'edit' && kelasTerpilih) {
      const berikutnya = daftarKelas.map((k) =>
        k.id === kelasTerpilih.id
          ? { ...k, nama: namaBersih, tahunAjaran: tahunAjaranInput }
          : k,
      );
      setDaftarKelas(berikutnya);
      simpanKelas(berikutnya);
      setKelasFormMode(null);
      setToastMessage('Data kelas berhasil diperbarui.');
      return;
    }

    const kelasBaru: Kelas = {
      id: `kelas-${Date.now()}`,
      nama: namaBersih,
      mapel: 'Matematika',
      tahunAjaran: tahunAjaranInput,
      kode: buatKodeKelas(),
    };
    const berikutnya = [kelasBaru, ...daftarKelas];
    setDaftarKelas(berikutnya);
    simpanKelas(berikutnya);
    setSelectedKelasId(kelasBaru.id);
    setKelasFormMode(null);
    setToastMessage(`Kelas ${kelasBaru.nama} berhasil dibuat.`);
  };

  // Handlers Siswa
  const bukaTambahSiswa = () => {
    setEditingSiswaId(null);
    setNamaSiswaInput('');
    setNisInput('');
    setTimInput('Komering');
    setErrorSiswa('');
    setShowSiswaForm(true);
    setShowCsvPanel(false);
  };

  const bukaEditSiswa = (siswa: Siswa) => {
    setEditingSiswaId(siswa.id);
    setNamaSiswaInput(siswa.nama);
    setNisInput(siswa.nis);
    setTimInput(siswa.timDefault);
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

  const handleSimpanSiswa = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!kelasTerpilih) return;

    const namaBersih = namaSiswaInput.trim();
    const nisBersih = nisInput.trim();
    if (!namaBersih || !nisBersih) {
      setErrorSiswa('Nama siswa dan NIS wajib diisi.');
      return;
    }

    if (editingSiswaId) {
      const berikutnya = daftarSiswa.map((s) =>
        s.id === editingSiswaId
          ? {
              ...s,
              nama: namaBersih,
              nis: nisBersih,
              timDefault: timInput,
            }
          : s,
      );
      setDaftarSiswa(berikutnya);
      simpanSiswa(berikutnya);
      setEditingSiswaId(null);
      setNamaSiswaInput('');
      setNisInput('');
      setErrorSiswa('');
      setToastMessage('Data siswa berhasil diperbarui.');
      return;
    }

    const siswaBaru: Siswa = {
      id: `siswa-${Date.now()}`,
      kelasId: kelasTerpilih.id,
      nama: namaBersih,
      nis: nisBersih,
      timDefault: timInput,
      akun: 'Belum login',
    };
    const berikutnya = [...daftarSiswa, siswaBaru];
    setDaftarSiswa(berikutnya);
    simpanSiswa(berikutnya);
    setNamaSiswaInput('');
    setNisInput('');
    setErrorSiswa('');
    setToastMessage(`Siswa ${siswaBaru.nama} ditambahkan.`);
  };

  const handleKonfirmasiHapusSiswa = () => {
    if (!siswaAkanDihapus) return;
    const berikutnya = daftarSiswa.filter((s) => s.id !== siswaAkanDihapus.id);
    setDaftarSiswa(berikutnya);
    simpanSiswa(berikutnya);
    if (editingSiswaId === siswaAkanDihapus.id) {
      setEditingSiswaId(null);
      setNamaSiswaInput('');
      setNisInput('');
    }
    setSiswaAkanDihapus(null);
    setToastMessage('Siswa berhasil dihapus.');
  };

  const handleBagiTimAcak = () => {
    if (!kelasTerpilih || siswaKelasTerpilih.length === 0) return;

    // Acak urutan tim lalu bagikan merata ke seluruh siswa di kelas terpilih
    const indeksSiswa = siswaKelasTerpilih.map((s) => s.id);
    for (let i = indeksSiswa.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [indeksSiswa[i], indeksSiswa[j]] = [indeksSiswa[j], indeksSiswa[i]];
    }

    const offset = Math.floor(Math.random() * DAFTAR_TIM.length);
    const petaTim = new Map<string, TimDefault>();
    indeksSiswa.forEach((id, idx) => {
      petaTim.set(id, DAFTAR_TIM[(idx + offset) % DAFTAR_TIM.length]);
    });

    const berikutnya = daftarSiswa.map((s) =>
      petaTim.has(s.id) ? { ...s, timDefault: petaTim.get(s.id)! } : s,
    );
    setDaftarSiswa(berikutnya);
    simpanSiswa(berikutnya);
    setToastMessage(
      `Tim default ${siswaKelasTerpilih.length} siswa berhasil dibagi acak.`,
    );
  };

  // Handlers Impor CSV
  const handleFileCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(typeof reader.result === 'string' ? reader.result : '');
      setErrorCsv('');
    };
    reader.readAsText(file);
  };

  const handleImporCsv = (e: React.FormEvent<HTMLFormElement>) => {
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

    const tambahan: Siswa[] = [];
    baris.forEach((line, idx) => {
      const kolom = line.split(/[;,]/).map((col) => col.trim());
      if (kolom.length < 2) return;
      // Lewati baris header jika ada
      if (
        idx === 0 &&
        kolom[0].toLowerCase() === 'nama' &&
        kolom[1].toLowerCase() === 'nis'
      ) {
        return;
      }
      const [nama, nis, timRaw] = kolom;
      if (!nama || !nis) return;
      tambahan.push({
        id: `siswa-${Date.now()}-${idx}`,
        kelasId: kelasTerpilih.id,
        nama,
        nis,
        timDefault: timRaw
          ? normalisasiTim(timRaw)
          : DAFTAR_TIM[tambahan.length % DAFTAR_TIM.length],
        akun: 'Belum login',
      });
    });

    if (tambahan.length === 0) {
      setErrorCsv(
        'Format CSV tidak valid. Gunakan format: Nama, NIS, Tim (opsional).',
      );
      return;
    }

    const berikutnya = [...daftarSiswa, ...tambahan];
    setDaftarSiswa(berikutnya);
    simpanSiswa(berikutnya);
    setCsvText('');
    setErrorCsv('');
    setShowCsvPanel(false);
    setToastMessage(`${tambahan.length} siswa berhasil diimpor dari CSV.`);
  };

  const handleResetContoh = () => {
    setDaftarKelas(kelasContoh);
    setDaftarSiswa(siswaContoh);
    simpanKelas(kelasContoh);
    simpanSiswa(siswaContoh);
    setSelectedKelasId(kelasContoh[0].id);
    setToastMessage('Data kelas dan siswa contoh dimuat ulang.');
  };

  return (
    <div>
      <section className="kelas-page-header">
        <div>
          <h1 className="page-title">Kelas &amp; siswa</h1>
          <p className="page-subtitle">
            Siswa bergabung ke kelas dengan kode kelas. Tim default dipakai
            otomatis di Territory Grid.
          </p>
        </div>
      </section>

      {daftarKelas.length === 0 && kelasFormMode === null ? (
        <section className="card table-card">
          <div className="empty-state">
            <div className="empty-state-title">Belum ada kelas terdaftar</div>
            <p className="empty-state-desc">
              Buat kelas baru agar siswa dapat bergabung menggunakan kode kelas.
            </p>
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleResetContoh}
              >
                Muat Ulang Data Contoh
              </button>
              <button
                type="button"
                className="btn-primary"
                onClick={bukaTambahKelas}
              >
                + Kelas
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="kelas-layout">
          {/* Kolom Kiri: Kelas Saya */}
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
                  kelasFormMode === 'edit' ? 'Form edit kelas' : 'Form tambah kelas'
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
                    placeholder="Contoh: XII IPS 1"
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
                  >
                    Batal
                  </button>
                  <button type="submit" className="btn-primary btn-sm-form">
                    Simpan
                  </button>
                </div>
              </form>
            )}

            <div className="kelas-list">
              {daftarKelas.map((kelas) => {
                const isSelected = kelasTerpilih?.id === kelas.id;
                const jumlah = jumlahSiswaPerKelas[kelas.id] ?? 0;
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
                      Kode bergabung: <strong>{kelas.kode}</strong>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Kolom Kanan: Detail Kelas & Daftar Siswa */}
          {kelasTerpilih && (
            <section
              className="card kelas-detail-card"
              aria-label={`Detail kelas ${kelasTerpilih.nama}`}
            >
              <div className="kelas-detail-header">
                <h2 className="kelas-detail-title">{kelasTerpilih.nama}</h2>
                <p className="kelas-detail-meta">
                  {kelasTerpilih.mapel} · {siswaKelasTerpilih.length} siswa ·
                  kode bergabung <strong>{kelasTerpilih.kode}</strong> ·{' '}
                  {kelasTerpilih.tahunAjaran}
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
                    onClick={handleBagiTimAcak}
                    disabled={siswaKelasTerpilih.length === 0}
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
                        opsional: Ogan, Lematang, Musi, Komering).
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
                    placeholder={'Contoh:\nBudi Santoso, 20261060, Ogan\nSiti Aminah, 20261061, Musi'}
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
                    >
                      Batal
                    </button>
                    <button type="submit" className="btn-primary btn-sm-form">
                      Impor siswa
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
                        onChange={(e) =>
                          setTimInput(e.target.value as TimDefault)
                        }
                      >
                        {DAFTAR_TIM.map((tim) => (
                          <option key={tim} value={tim}>
                            {tim}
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
                    >
                      Batal
                    </button>
                    <button type="submit" className="btn-primary btn-sm-form">
                      {editingSiswaId ? 'Simpan perubahan' : 'Simpan siswa'}
                    </button>
                  </div>
                </form>
              )}

              {siswaKelasTerpilih.length === 0 ? (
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
                        <th style={{ width: '130px' }}>Tim default</th>
                        <th style={{ width: '115px' }}>Akun</th>
                        <th style={{ width: '148px' }}></th>
                      </tr>
                    </thead>
                    <tbody>
                      {siswaKelasTerpilih.map((siswa, index) => (
                        <tr key={siswa.id}>
                          <td className="quiz-soal-no">{index + 1}</td>
                          <td className="siswa-name-cell">{siswa.nama}</td>
                          <td className="siswa-nis-cell">{siswa.nis}</td>
                          <td>
                            <span
                              className={`badge ${getTimBadgeClass(siswa.timDefault)}`}
                            >
                              {siswa.timDefault}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`siswa-akun-status ${
                                siswa.akun === 'Aktif'
                                  ? 'is-aktif'
                                  : 'is-belum-login'
                              }`}
                            >
                              {siswa.akun}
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {siswaAkanDihapus && (
        <ConfirmDialog
          title="Hapus siswa ini?"
          description="Data siswa yang dihapus dari kelas tidak bisa dikembalikan."
          itemTitle={siswaAkanDihapus.nama}
          itemMeta={`NIS ${siswaAkanDihapus.nis} · Tim ${siswaAkanDihapus.timDefault}`}
          confirmLabel="Hapus Siswa"
          ariaLabel="Konfirmasi hapus siswa"
          onBatal={() => setSiswaAkanDihapus(null)}
          onKonfirmasi={handleKonfirmasiHapusSiswa}
        />
      )}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </div>
  );
}
