import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ambilSmartboard,
  ambilTokenSmartboard,
  buatKodePairingSementara,
  keluarSmartboard,
  loginGuruSmartboard,
  statusKodePairingSementara,
} from '../services/api.js';
import '../styles/arena-login.css';

export default function ArenaLoginPage() {
  const navigate = useNavigate();
  const [kode, setKode] = useState('');
  const [sisaDetik, setSisaDetik] = useState(60);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [keluarOtomatis, setKeluarOtomatis] = useState(true);
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);
  const timerRef = useRef(null);

  const selesaiMasuk = useCallback(() => {
    if (keluarOtomatis) {
      localStorage.setItem('dolan-smartboard-keluar-pada', String(Date.now() + 30 * 60 * 1000));
    } else {
      localStorage.removeItem('dolan-smartboard-keluar-pada');
    }
    navigate('/beranda', { replace: true });
  }, [keluarOtomatis, navigate]);

  const buatKodeBaru = useCallback(async () => {
    try {
      const data = await buatKodePairingSementara();
      setKode(data.kodePairing);
      setSisaDetik(data.berlakuDetik || 60);
      setError('');
    } catch (err) {
      setError(err.message || 'Gagal membuat kode pairing.');
    }
  }, []);

  useEffect(() => {
    const keluarPada = Number(localStorage.getItem('dolan-smartboard-keluar-pada') || 0);
    if (keluarPada && keluarPada < Date.now()) keluarSmartboard();
    if (ambilTokenSmartboard() && ambilSmartboard()) {
      navigate('/beranda', { replace: true });
      return;
    }
    buatKodeBaru();
  }, [buatKodeBaru, navigate]);

  useEffect(() => {
    if (!kode) return undefined;
    timerRef.current = window.setInterval(async () => {
      setSisaDetik((prev) => {
        if (prev <= 1) {
          buatKodeBaru();
          return 60;
        }
        return prev - 1;
      });
      try {
        const status = await statusKodePairingSementara(kode);
        if (status.terhubung) selesaiMasuk();
      } catch {
        buatKodeBaru();
      }
    }, 1000);
    return () => window.clearInterval(timerRef.current);
  }, [kode, buatKodeBaru, selesaiMasuk]);

  async function submitLogin(event) {
    event.preventDefault();
    setError('');
    setMemproses(true);
    try {
      await loginGuruSmartboard(email.trim(), password);
      selesaiMasuk();
    } catch (err) {
      setError(err.message || 'Gagal masuk sebagai guru.');
    } finally {
      setMemproses(false);
    }
  }

  const tautanHubungkan = kode
    ? `${import.meta.env.VITE_WEB_URL || 'http://localhost:5173'}/guru/pengaturan?kodeSmartboard=${encodeURIComponent(kode)}`
    : window.location.origin;

  return (
    <section className="arena-login-page">
      <header className="arena-login-topbar">
        <div className="arena-login-brand"><span>G</span><strong>GameEdu Arena</strong></div>
        <div className="arena-login-room">Smartboard · [Nama Ruang Kelas]</div>
      </header>

      <h1>Masuk sebagai guru</h1>

      <div className="arena-login-grid">
        <article className="arena-login-card arena-login-qr-card">
          <div className="arena-login-qr">
            {kode ? <QRCodeSVG value={tautanHubungkan} size={210} /> : <span>Memuat kode…</span>}
          </div>
          <div>
            <p className="arena-login-recommended">Disarankan</p>
            <h2>Pindai dari HP atau laptop</h2>
            <p>
              Buka dashboard guru, pilih <strong>Hubungkan smartboard</strong>, lalu pindai kode ini.
              Kata sandi tidak perlu diketik di layar kelas.
            </p>
            <p className="arena-login-code-label">Atau masukkan kode <strong>{kode || '------'}</strong></p>
            <small>Kode berganti setiap 60 detik. Sisa {sisaDetik} detik.</small>
          </div>
        </article>

        <article className="arena-login-card">
          <h2>Masuk dengan akun</h2>
          <form onSubmit={submitLogin} className="arena-login-form">
            <label>
              Email guru
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@sekolah.sch.id" required />
            </label>
            <label>
              Kata sandi
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <label className="arena-login-check">
              <input type="checkbox" checked={keluarOtomatis} onChange={(e) => setKeluarOtomatis(e.target.checked)} />
              Keluar otomatis setelah 30 menit tidak aktif
            </label>
            {error && <div className="arena-login-error" role="alert">{error}</div>}
            <button type="submit" disabled={memproses}>{memproses ? 'Memproses…' : 'Masuk'}</button>
          </form>
        </article>
      </div>
    </section>
  );
}
