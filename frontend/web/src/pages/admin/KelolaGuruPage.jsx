import { useCallback, useEffect, useMemo, useState } from 'react';
import ConfirmModal from '../../components/guru/ConfirmModal.jsx';
import GuruFormModal from '../../components/guru/GuruFormModal.jsx';
import ResetPasswordModal from '../../components/guru/ResetPasswordModal.jsx';
import ToastBanner from '../../components/guru/ToastBanner.jsx';
import {
  ambilDaftarGuruAdmin,
  ambilRiwayatGuruAdmin,
  ambilGuru,
  resetPasswordGuruAdmin,
  tambahGuruAdmin,
  ubahGuruAdmin,
  ubahStatusGuruAdmin,
} from '../../services/api.js';
import '../../styles/kuis-soal.css';

export default function KelolaGuruPage() {
  const adminAktif = ambilGuru();

  const [daftarGuru, setDaftarGuru] = useState([]);
  const [riwayat, setRiwayat] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');
  const [kataKunci, setKataKunci] = useState('');

  const [modalFormTerbuka, setModalFormTerbuka] = useState(false);
  const [guruDiedit, setGuruDiedit] = useState(null);
  const [errorForm, setErrorForm] = useState('');
  const [menyimpanForm, setMenyimpanForm] = useState(false);

  const [guruUbahStatus, setGuruUbahStatus] = useState(null);
  const [menyimpanStatus, setMenyimpanStatus] = useState(false);

  const [guruResetPassword, setGuruResetPassword] = useState(null);
  const [errorResetPassword, setErrorResetPassword] = useState('');
  const [menyimpanPassword, setMenyimpanPassword] = useState(false);

  const [pesanSukses, setPesanSukses] = useState('');
  const [errorAksi, setErrorAksi] = useState('');

  const muatDaftarGuru = useCallback(async () => {
    setMemuat(true);
    setErrorMuat('');
    try {
      const [daftar, daftarRiwayat] = await Promise.all([
        ambilDaftarGuruAdmin(),
        ambilRiwayatGuruAdmin(),
      ]);
      setDaftarGuru(Array.isArray(daftar) ? daftar : []);
      setRiwayat(Array.isArray(daftarRiwayat) ? daftarRiwayat : []);
    } catch (err) {
      setErrorMuat(
        err.message || 'Gagal memuat daftar akun guru dari server.',
      );
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muatDaftarGuru();
  }, [muatDaftarGuru]);

  const ringkasan = useMemo(() => ({
    total: daftarGuru.length,
    guruAktif: daftarGuru.filter((item) => item.peran === 'guru' && item.status === 'aktif').length,
    guruNonaktif: daftarGuru.filter((item) => item.peran === 'guru' && item.status === 'nonaktif').length,
    admin: daftarGuru.filter((item) => item.peran === 'admin').length,
  }), [daftarGuru]);

  const guruTersaring = useMemo(() => {
    const query = kataKunci.trim().toLowerCase();
    if (!query) return daftarGuru;

    return daftarGuru.filter((item) => {
      const nama = String(item.nama || '').toLowerCase();
      const email = String(item.email || '').toLowerCase();
      const mapel = String(item.mapel || '').toLowerCase();
      return (
        nama.includes(query) || email.includes(query) || mapel.includes(query)
      );
    });
  }, [daftarGuru, kataKunci]);

  const bukaModalTambah = () => {
    setGuruDiedit(null);
    setErrorForm('');
    setModalFormTerbuka(true);
  };

  const bukaModalEdit = (guru) => {
    setGuruDiedit(guru);
    setErrorForm('');
    setModalFormTerbuka(true);
  };

  const tutupModalForm = () => {
    setModalFormTerbuka(false);
    setGuruDiedit(null);
    setErrorForm('');
  };

  const handleSimpanGuru = async (payload) => {
    setMenyimpanForm(true);
    setErrorForm('');
    setErrorAksi('');
    try {
      if (guruDiedit) {
        await ubahGuruAdmin(guruDiedit.id, payload);
        tutupModalForm();
        setPesanSukses(`Akun ${payload.nama} berhasil diperbarui.`);
      } else {
        await tambahGuruAdmin(payload);
        tutupModalForm();
        setPesanSukses(`Akun ${payload.nama} berhasil ditambahkan.`);
      }
      await muatDaftarGuru();
    } catch (err) {
      setErrorForm(err.message || 'Gagal menyimpan data akun guru.');
    } finally {
      setMenyimpanForm(false);
    }
  };

  const handleKonfirmasiStatus = async () => {
    if (!guruUbahStatus) return;
    const statusBaru =
      guruUbahStatus.status === 'aktif' ? 'nonaktif' : 'aktif';
    setMenyimpanStatus(true);
    setErrorAksi('');
    try {
      await ubahStatusGuruAdmin(guruUbahStatus.id, statusBaru);
      const namaTarget = guruUbahStatus.nama;
      setGuruUbahStatus(null);
      setPesanSukses(
        statusBaru === 'nonaktif'
          ? `Akun ${namaTarget} berhasil dinonaktifkan.`
          : `Akun ${namaTarget} berhasil diaktifkan kembali.`,
      );
      await muatDaftarGuru();
    } catch (err) {
      setErrorAksi(err.message || 'Gagal mengubah status akun guru.');
      setGuruUbahStatus(null);
    } finally {
      setMenyimpanStatus(false);
    }
  };

  const handleSimpanResetPassword = async (passwordBaru) => {
    if (!guruResetPassword) return;
    setMenyimpanPassword(true);
    setErrorResetPassword('');
    setErrorAksi('');
    try {
      await resetPasswordGuruAdmin(guruResetPassword.id, passwordBaru);
      const namaTarget = guruResetPassword.nama;
      setGuruResetPassword(null);
      setPesanSukses(`Kata sandi ${namaTarget} berhasil direset.`);
      await muatDaftarGuru();
    } catch (err) {
      setErrorResetPassword(
        err.message || 'Gagal mereset kata sandi akun guru.',
      );
    } finally {
      setMenyimpanPassword(false);
    }
  };

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-page-header-card">
        <div>
          <h1 className="dolan-page-title">Kelola Guru</h1>
          <p className="dolan-page-subtitle">
            Tambah, ubah, aktifkan atau nonaktifkan, dan reset kata sandi akun
            guru dari dashboard admin.
          </p>
        </div>
        <div className="dolan-header-actions">
          <button
            type="button"
            className="dolan-btn-primary"
            onClick={bukaModalTambah}
          >
            + Tambah Guru
          </button>
        </div>
      </section>

      {errorMuat && (
        <div className="dolan-alert-error" role="alert">
          <span>{errorMuat}</span>
          <button
            type="button"
            className="dolan-btn-secondary"
            onClick={muatDaftarGuru}
          >
            Coba Lagi
          </button>
        </div>
      )}

      {errorAksi && (
        <div className="dolan-alert-error" role="alert">
          <span>{errorAksi}</span>
          <button
            type="button"
            className="dolan-btn-secondary"
            onClick={() => setErrorAksi('')}
          >
            Tutup
          </button>
        </div>
      )}


      <section className="dolan-admin-summary" aria-label="Ringkasan akun">
        <div className="dolan-card"><strong>{ringkasan.total}</strong><span>Total akun</span></div>
        <div className="dolan-card"><strong>{ringkasan.guruAktif}</strong><span>Guru aktif</span></div>
        <div className="dolan-card"><strong>{ringkasan.guruNonaktif}</strong><span>Guru nonaktif</span></div>
        <div className="dolan-card"><strong>{ringkasan.admin}</strong><span>Admin</span></div>
      </section>

      <section className="dolan-card dolan-filter-toolbar">
        <input
          type="search"
          className="dolan-search-input"
          value={kataKunci}
          onChange={(e) => setKataKunci(e.target.value)}
          placeholder="Cari nama, email, atau mata pelajaran..."
          aria-label="Cari akun guru"
        />
        {kataKunci.trim() !== '' && (
          <button
            type="button"
            className="dolan-btn-outline-sm"
            onClick={() => setKataKunci('')}
          >
            Kosongkan pencarian
          </button>
        )}
      </section>

      <section className="dolan-card">
        {memuat ? (
          <div className="dolan-empty-state" role="status">
            <p className="dolan-muted-text" style={{ marginBottom: 0 }}>
              Memuat daftar akun guru...
            </p>
          </div>
        ) : errorMuat && daftarGuru.length === 0 ? (
          <div className="dolan-empty-state">
            <div className="dolan-empty-title">
              Daftar guru belum dapat dimuat
            </div>
            <p className="dolan-empty-desc">
              Periksa koneksi backend atau pastikan akses admin sudah aktif.
            </p>
            <button
              type="button"
              className="dolan-btn-secondary"
              onClick={muatDaftarGuru}
            >
              Coba Lagi
            </button>
          </div>
        ) : daftarGuru.length === 0 ? (
          <div className="dolan-empty-state">
            <div className="dolan-empty-title">Belum ada akun guru</div>
            <p className="dolan-empty-desc">
              Tambahkan akun guru pertama agar mereka dapat login ke dashboard.
            </p>
            <button
              type="button"
              className="dolan-btn-primary"
              onClick={bukaModalTambah}
            >
              + Tambah Guru
            </button>
          </div>
        ) : guruTersaring.length === 0 ? (
          <div className="dolan-empty-state">
            <div className="dolan-empty-title">
              Guru yang dicari tidak ditemukan
            </div>
            <p className="dolan-empty-desc">
              Tidak ada akun yang cocok dengan kata kunci &ldquo;{kataKunci}
              &rdquo;.
            </p>
            <button
              type="button"
              className="dolan-btn-secondary"
              onClick={() => setKataKunci('')}
            >
              Kosongkan pencarian
            </button>
          </div>
        ) : (
          <div className="dolan-table-responsive">
            <table className="dolan-soal-table dolan-admin-table">
              <thead>
                <tr>
                  <th>Nama</th>
                  <th>Email</th>
                  <th>Mata Pelajaran</th>
                  <th>Sekolah</th>
                  <th>Peran</th>
                  <th>Status</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {guruTersaring.map((item) => {
                  const adalahAkunSendiri =
                    adminAktif?.id !== undefined &&
                    Number(item.id) === Number(adminAktif.id);
                  const sedangAktif = item.status === 'aktif';

                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="dolan-soal-text">{item.nama}</div>
                      </td>
                      <td>{item.email}</td>
                      <td>{item.mapel || '-'}</td>
                      <td>{item.sekolah || '-'}</td>
                      <td>
                        <span
                          className={`dolan-badge ${
                            item.peran === 'admin'
                              ? 'dolan-badge-admin'
                              : 'dolan-badge-guru'
                          }`}
                        >
                          {item.peran === 'admin' ? 'Admin' : 'Guru'}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`dolan-badge ${
                            sedangAktif
                              ? 'dolan-badge-siap'
                              : 'dolan-badge-nonaktif'
                          }`}
                        >
                          {sedangAktif ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td>
                        <div className="dolan-table-aksi dolan-admin-aksi">
                          <button
                            type="button"
                            className="dolan-btn-outline-sm"
                            onClick={() => bukaModalEdit(item)}
                          >
                            Edit
                          </button>
                          {!adalahAkunSendiri ? (
                            <button
                              type="button"
                              className={`dolan-btn-outline-sm ${
                                sedangAktif ? 'dolan-btn-outline-danger' : ''
                              }`}
                              onClick={() => setGuruUbahStatus(item)}
                            >
                              {sedangAktif ? 'Nonaktifkan' : 'Aktifkan'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="dolan-btn-outline-sm"
                              disabled
                              title="Admin tidak dapat menonaktifkan akunnya sendiri"
                            >
                              Akun Anda
                            </button>
                          )}
                          <button
                            type="button"
                            className="dolan-btn-outline-sm"
                            onClick={() => {
                              setErrorResetPassword('');
                              setGuruResetPassword(item);
                            }}
                          >
                            Reset Kata Sandi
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


      <section className="dolan-card dolan-admin-history">
        <h2>Riwayat Perubahan Akun</h2>
        {riwayat.length === 0 ? (
          <p className="dolan-muted-text">Belum ada perubahan akun yang tercatat.</p>
        ) : (
          <ul>
            {riwayat.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.detail}</strong>
                  <span>Oleh {item.admin_nama || 'Admin'}</span>
                </div>
                <time>{new Date(item.created_at).toLocaleString('id-ID')}</time>
              </li>
            ))}
          </ul>
        )}
      </section>

      {modalFormTerbuka && (
        <GuruFormModal
          guruAwal={guruDiedit}
          submitting={menyimpanForm}
          apiError={errorForm}
          onBatal={tutupModalForm}
          onSimpan={handleSimpanGuru}
        />
      )}

      {guruUbahStatus && (
        <ConfirmModal
          title={
            guruUbahStatus.status === 'aktif'
              ? 'Nonaktifkan akun guru?'
              : 'Aktifkan kembali akun guru?'
          }
          description={
            guruUbahStatus.status === 'aktif'
              ? 'Guru yang dinonaktifkan tidak akan bisa masuk ke dashboard sampai diaktifkan kembali.'
              : 'Guru ini akan dapat masuk kembali ke dashboard menggunakan akunnya.'
          }
          itemTitle={guruUbahStatus.nama}
          itemMeta={`${guruUbahStatus.email}${guruUbahStatus.mapel ? ` · ${guruUbahStatus.mapel}` : ''}`}
          warningText={
            guruUbahStatus.status === 'aktif'
              ? 'Data kuis, soal, kelas, dan laporan milik guru tetap tersimpan.'
              : undefined
          }
          confirmLabel={
            guruUbahStatus.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'
          }
          submittingLabel={
            guruUbahStatus.status === 'aktif'
              ? 'Menonaktifkan...'
              : 'Mengaktifkan...'
          }
          confirmButtonClass={
            guruUbahStatus.status === 'aktif'
              ? 'dolan-btn-danger'
              : 'dolan-btn-primary'
          }
          submitting={menyimpanStatus}
          onBatal={() => setGuruUbahStatus(null)}
          onKonfirmasi={handleKonfirmasiStatus}
        />
      )}

      {guruResetPassword && (
        <ResetPasswordModal
          guruTarget={guruResetPassword}
          submitting={menyimpanPassword}
          apiError={errorResetPassword}
          onBatal={() => {
            setGuruResetPassword(null);
            setErrorResetPassword('');
          }}
          onSimpan={handleSimpanResetPassword}
        />
      )}

      {pesanSukses && (
        <ToastBanner message={pesanSukses} onClose={() => setPesanSukses('')} />
      )}
    </div>
  );
}
