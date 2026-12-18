import { useEffect, useState } from 'react';
import {
  ambilGuru,
  ambilProfilGuru,
  gantiPasswordGuru,
  ubahProfilGuru,
} from '../../services/api.js';
import '../../styles/kuis-soal.css';

export default function PengaturanAdminPage() {
  const tersimpan = ambilGuru();
  const [nama, setNama] = useState(tersimpan?.nama || '');
  const [email, setEmail] = useState(tersimpan?.email || '');
  const [sekolah, setSekolah] = useState(tersimpan?.sekolah || '');
  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasi, setKonfirmasi] = useState('');
  const [pesan, setPesan] = useState('');
  const [error, setError] = useState('');
  const [menyimpan, setMenyimpan] = useState(false);

  useEffect(() => {
    ambilProfilGuru()
      .then((profil) => {
        setNama(profil.nama || '');
        setEmail(profil.email || '');
        setSekolah(profil.sekolah || '');
      })
      .catch((err) => setError(err.message || 'Gagal memuat profil admin.'));
  }, []);

  async function simpanProfil(event) {
    event.preventDefault();
    setPesan('');
    setError('');
    if (!nama.trim()) return setError('Nama admin wajib diisi.');
    setMenyimpan(true);
    try {
      const profil = await ubahProfilGuru({
        nama: nama.trim(),
        mapel: '',
        sekolah: sekolah.trim(),
      });
      setNama(profil.nama || '');
      setSekolah(profil.sekolah || '');
      setPesan('Profil admin berhasil diperbarui.');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan profil admin.');
    } finally {
      setMenyimpan(false);
    }
  }

  async function simpanPassword(event) {
    event.preventDefault();
    setPesan('');
    setError('');
    if (passwordBaru.length < 8) return setError('Kata sandi baru minimal 8 karakter.');
    if (passwordBaru !== konfirmasi) return setError('Konfirmasi kata sandi tidak sama.');
    setMenyimpan(true);
    try {
      await gantiPasswordGuru({
        passwordLama,
        passwordBaru,
        konfirmasiPassword: konfirmasi,
      });
      setPasswordLama('');
      setPasswordBaru('');
      setKonfirmasi('');
      setPesan('Kata sandi admin berhasil diperbarui.');
    } catch (err) {
      setError(err.message || 'Gagal mengganti kata sandi admin.');
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <div className="dolan-page">
      <section className="dolan-card dolan-page-header-card">
        <div>
          <h1 className="dolan-page-title">Pengaturan Admin</h1>
          <p className="dolan-page-subtitle">Ubah profil dan kata sandi akun adminmu sendiri.</p>
        </div>
      </section>

      {error && <div className="dolan-alert-error" role="alert">{error}</div>}
      {pesan && <div className="dolan-card" role="status">{pesan}</div>}

      <section className="dolan-card dolan-admin-settings">
        <h2>Profil Admin</h2>
        <form onSubmit={simpanProfil}>
          <label>Nama<input value={nama} onChange={(e) => setNama(e.target.value)} required /></label>
          <label>Email<input value={email} disabled /></label>
          <label>Sekolah<input value={sekolah} onChange={(e) => setSekolah(e.target.value)} /></label>
          <button className="dolan-btn-primary" type="submit" disabled={menyimpan}>Simpan Profil</button>
        </form>
      </section>

      <section className="dolan-card dolan-admin-settings">
        <h2>Ganti Kata Sandi</h2>
        <form onSubmit={simpanPassword}>
          <label>Kata sandi lama<input type="password" value={passwordLama} onChange={(e) => setPasswordLama(e.target.value)} required /></label>
          <label>Kata sandi baru<input type="password" value={passwordBaru} onChange={(e) => setPasswordBaru(e.target.value)} required /></label>
          <label>Konfirmasi kata sandi baru<input type="password" value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} required /></label>
          <button className="dolan-btn-primary" type="submit" disabled={menyimpan}>Ganti Kata Sandi</button>
        </form>
      </section>
    </div>
  );
}
