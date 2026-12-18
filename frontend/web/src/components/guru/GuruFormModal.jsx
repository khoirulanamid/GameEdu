import { useEffect, useState } from 'react';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function GuruFormModal({
  guruAwal = null,
  submitting = false,
  apiError = '',
  onBatal,
  onSimpan,
}) {
  const modeEdit = Boolean(guruAwal);
  const [nama, setNama] = useState(guruAwal?.nama ?? '');
  const [email, setEmail] = useState(guruAwal?.email ?? '');
  const [password, setPassword] = useState('');
  const [mapel, setMapel] = useState(guruAwal?.mapel ?? '');
  const [sekolah, setSekolah] = useState(guruAwal?.sekolah ?? '');
  const [peran, setPeran] = useState(guruAwal?.peran ?? 'guru');
  const [errorLokal, setErrorLokal] = useState('');

  useEffect(() => {
    const tutupDenganEscape = (e) => {
      if (e.key === 'Escape' && !submitting) {
        onBatal();
      }
    };
    window.addEventListener('keydown', tutupDenganEscape);
    return () => window.removeEventListener('keydown', tutupDenganEscape);
  }, [onBatal, submitting]);

  const handleSubmit = (e) => {
    e.preventDefault();
    const namaTrim = nama.trim();
    const emailTrim = email.trim().toLowerCase();
    const mapelTrim = mapel.trim();
    const sekolahTrim = sekolah.trim();

    if (!namaTrim || !emailTrim || !mapelTrim || !sekolahTrim) {
      setErrorLokal(
        'Nama, email, mata pelajaran, dan sekolah wajib diisi.',
      );
      return;
    }
    if (!EMAIL_REGEX.test(emailTrim)) {
      setErrorLokal('Format email tidak valid.');
      return;
    }
    if (!modeEdit && !password) {
      setErrorLokal('Kata sandi awal wajib diisi.');
      return;
    }
    if (namaTrim.length > 100) {
      setErrorLokal('Nama lengkap maksimal 100 karakter.');
      return;
    }
    if (emailTrim.length > 120) {
      setErrorLokal('Email maksimal 120 karakter.');
      return;
    }
    if (mapelTrim.length > 60) {
      setErrorLokal('Mata pelajaran maksimal 60 karakter.');
      return;
    }
    if (sekolahTrim.length > 120) {
      setErrorLokal('Nama sekolah maksimal 120 karakter.');
      return;
    }

    setErrorLokal('');
    const payload = {
      nama: namaTrim,
      email: emailTrim,
      mapel: mapelTrim,
      sekolah: sekolahTrim,
      peran: peran === 'admin' ? 'admin' : 'guru',
    };
    if (!modeEdit) {
      payload.password = password;
    }
    onSimpan(payload);
  };

  const pesanError = errorLokal || apiError;

  return (
    <div
      className="dolan-modal-overlay"
      onClick={() => {
        if (!submitting) onBatal();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={modeEdit ? 'Edit akun guru' : 'Tambah akun guru'}
    >
      <div
        className="dolan-modal-card dolan-modal-card-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="dolan-modal-title">
          {modeEdit ? 'Edit akun guru' : 'Tambah akun guru'}
        </h2>
        <p className="dolan-modal-desc">
          {modeEdit
            ? 'Perbarui identitas, mata pelajaran, sekolah, atau peran akun guru.'
            : 'Buat akun baru agar guru dapat masuk dan mengelola kelasnya sendiri.'}
        </p>

        <form onSubmit={handleSubmit} className="dolan-form-stack" noValidate>
          <div className="dolan-form-grid-2">
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="admin-guru-nama">
                Nama lengkap
              </label>
              <input
                id="admin-guru-nama"
                type="text"
                className="dolan-form-input"
                maxLength={100}
                value={nama}
                onChange={(e) => {
                  setNama(e.target.value);
                  setErrorLokal('');
                }}
                placeholder="Contoh: Siti Rahayu, S.Pd."
                autoFocus
              />
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="admin-guru-email">
                Email
              </label>
              <input
                id="admin-guru-email"
                type="email"
                className="dolan-form-input"
                maxLength={120}
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setErrorLokal('');
                }}
                placeholder="guru@sekolah.sch.id"
              />
            </div>

            {!modeEdit && (
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor="admin-guru-password">
                  Kata sandi awal
                </label>
                <input
                  id="admin-guru-password"
                  type="password"
                  className="dolan-form-input"
                  maxLength={100}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setErrorLokal('');
                  }}
                  placeholder="Buat kata sandi awal"
                  autoComplete="new-password"
                />
              </div>
            )}

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="admin-guru-mapel">
                Mata pelajaran
              </label>
              <input
                id="admin-guru-mapel"
                type="text"
                className="dolan-form-input"
                maxLength={60}
                value={mapel}
                onChange={(e) => {
                  setMapel(e.target.value);
                  setErrorLokal('');
                }}
                placeholder="Contoh: Matematika"
              />
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="admin-guru-sekolah">
                Sekolah
              </label>
              <input
                id="admin-guru-sekolah"
                type="text"
                className="dolan-form-input"
                maxLength={120}
                value={sekolah}
                onChange={(e) => {
                  setSekolah(e.target.value);
                  setErrorLokal('');
                }}
                placeholder="Contoh: SMA Negeri 1 Nusantara"
              />
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="admin-guru-peran">
                Peran
              </label>
              <select
                id="admin-guru-peran"
                className="dolan-form-input"
                value={peran}
                onChange={(e) => setPeran(e.target.value)}
              >
                <option value="guru">Guru</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {pesanError && (
            <p className="dolan-form-error" role="alert">
              {pesanError}
            </p>
          )}

          <div className="dolan-modal-actions">
            <button
              type="button"
              className="dolan-btn-secondary"
              onClick={onBatal}
              disabled={submitting}
            >
              Batal
            </button>
            <button
              type="submit"
              className="dolan-btn-primary"
              disabled={submitting}
            >
              {submitting
                ? 'Menyimpan...'
                : modeEdit
                  ? 'Simpan perubahan'
                  : 'Simpan guru'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
