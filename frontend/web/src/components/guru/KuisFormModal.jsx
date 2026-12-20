import { useEffect, useState } from 'react';
import { ambilDaftarKelas } from '../../services/api';

export default function KuisFormModal({
  kuisAwal = null,
  submitting = false,
  apiError = '',
  onBatal,
  onSimpan,
}) {
  const [judul, setJudul] = useState(kuisAwal?.judul ?? '');
  const [mapel, setMapel] = useState(kuisAwal?.mapel ?? '');
  const [bab, setBab] = useState(kuisAwal?.bab ?? '');
  const [kelasSasaran, setKelasSasaran] = useState(
    kuisAwal?.kelas_sasaran ?? '',
  );
  const [daftarKelas, setDaftarKelas] = useState([]);
  const [status, setStatus] = useState(kuisAwal?.status ?? 'draf');
  const [errorLokal, setErrorLokal] = useState('');

  useEffect(() => {
    ambilDaftarKelas()
      .then((hasil) => {
        const daftar = Array.isArray(hasil) ? hasil : [];
        setDaftarKelas(daftar);
        setKelasSasaran((sekarang) => sekarang || daftar[0]?.nama || '');
      })
      .catch(() => setDaftarKelas([]));
  }, []);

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
    const judulTrim = judul.trim();
    const mapelTrim = mapel.trim();
    const babTrim = bab.trim();
    const kelasTrim = kelasSasaran.trim();

    if (!judulTrim || !mapelTrim || !babTrim || !kelasTrim) {
      setErrorLokal(
        'Judul, mata pelajaran, bab, dan kelas sasaran wajib diisi. Kalau belum ada kelas, buat kelas dulu di Kelas & Siswa.',
      );
      return;
    }
    if (kelasTrim.length > 10) {
      setErrorLokal('Kelas sasaran maksimal 10 karakter.');
      return;
    }

    setErrorLokal('');
    onSimpan({
      judul: judulTrim,
      mapel: mapelTrim,
      bab: babTrim,
      kelas_sasaran: kelasTrim,
      status,
    });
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
      aria-label={kuisAwal ? 'Edit kuis' : 'Buat kuis baru'}
    >
      <div
        className="dolan-modal-card dolan-modal-card-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="dolan-modal-title">
          {kuisAwal ? 'Edit kuis' : 'Kuis baru'}
        </h2>
        <p className="dolan-modal-desc">
          {kuisAwal
            ? 'Perbarui informasi kuis ini.'
            : 'Buat kumpulan soal baru per bab untuk dipakai di sesi kelas maupun latihan.'}
        </p>

        <form onSubmit={handleSubmit} className="dolan-form-stack">
          <div className="dolan-form-field">
            <label className="dolan-form-label" htmlFor="kuis-judul">
              Judul kuis
            </label>
            <input
              id="kuis-judul"
              type="text"
              className="dolan-form-input"
              maxLength={150}
              value={judul}
              onChange={(e) => {
                setJudul(e.target.value);
                setErrorLokal('');
              }}
              placeholder="Contoh: Bangun Datar Kelas VII"
            />
          </div>

          <div className="dolan-form-grid-2">
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="kuis-mapel">
                Mata pelajaran
              </label>
              <input
                id="kuis-mapel"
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
              <label className="dolan-form-label" htmlFor="kuis-bab">
                Bab
              </label>
              <input
                id="kuis-bab"
                type="text"
                className="dolan-form-input"
                maxLength={60}
                value={bab}
                onChange={(e) => {
                  setBab(e.target.value);
                  setErrorLokal('');
                }}
                placeholder="Contoh: Bab 3 · Bangun Datar"
              />
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="kuis-kelas">
                Kelas sasaran
              </label>
              <select
                id="kuis-kelas"
                className="dolan-form-input"
                value={kelasSasaran}
                onChange={(e) => {
                  setKelasSasaran(e.target.value);
                  setErrorLokal('');
                }}
              >
                {daftarKelas.length === 0 && (
                  <option value="">Belum ada kelas</option>
                )}
                {kelasSasaran && !daftarKelas.some((k) => k.nama === kelasSasaran) && (
                  <option value={kelasSasaran}>{kelasSasaran}</option>
                )}
                {daftarKelas.map((kelas) => (
                  <option key={kelas.id} value={kelas.nama}>
                    {kelas.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="kuis-status">
                Status kuis
              </label>
              <select
                id="kuis-status"
                className="dolan-form-input"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="draf">Draf</option>
                <option value="siap">Siap</option>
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
                : kuisAwal
                  ? 'Simpan perubahan'
                  : 'Simpan kuis'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
