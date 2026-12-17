import { useEffect, useState } from 'react';

export default function ResetPasswordModal({
  guruTarget,
  submitting = false,
  apiError = '',
  onBatal,
  onSimpan,
}) {
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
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
    if (!passwordBaru) {
      setErrorLokal('Kata sandi baru wajib diisi.');
      return;
    }
    if (passwordBaru !== konfirmasiPassword) {
      setErrorLokal('Konfirmasi kata sandi baru tidak sama.');
      return;
    }

    setErrorLokal('');
    onSimpan(passwordBaru);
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
      aria-label="Reset kata sandi guru"
    >
      <div className="dolan-modal-card" onClick={(e) => e.stopPropagation()}>
        <h2 className="dolan-modal-title">Reset kata sandi</h2>
        <p className="dolan-modal-desc">
          Buat kata sandi baru untuk akun guru berikut, lalu sampaikan secara
          langsung ke guru yang bersangkutan.
        </p>

        <div className="dolan-modal-item">{guruTarget?.nama}</div>
        {guruTarget?.email && (
          <p className="dolan-modal-meta">{guruTarget.email}</p>
        )}

        <form onSubmit={handleSubmit} className="dolan-form-stack" noValidate>
          <div className="dolan-form-field">
            <label className="dolan-form-label" htmlFor="reset-password-baru">
              Kata sandi baru
            </label>
            <input
              id="reset-password-baru"
              type="password"
              className="dolan-form-input"
              maxLength={100}
              value={passwordBaru}
              onChange={(e) => {
                setPasswordBaru(e.target.value);
                setErrorLokal('');
              }}
              placeholder="Masukkan kata sandi baru"
              autoComplete="new-password"
              autoFocus
            />
          </div>

          <div className="dolan-form-field">
            <label
              className="dolan-form-label"
              htmlFor="reset-password-konfirmasi"
            >
              Konfirmasi kata sandi baru
            </label>
            <input
              id="reset-password-konfirmasi"
              type="password"
              className="dolan-form-input"
              maxLength={100}
              value={konfirmasiPassword}
              onChange={(e) => {
                setKonfirmasiPassword(e.target.value);
                setErrorLokal('');
              }}
              placeholder="Ulangi kata sandi baru"
              autoComplete="new-password"
            />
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
              {submitting ? 'Menyimpan...' : 'Simpan kata sandi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
