import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ambilSmartboard,
  ambilTokenSmartboard,
  keluarSmartboard,
  pairingSmartboard,
} from '../../services/api.js';

export default function ArenaLoginPage() {
  const navigate = useNavigate();
  const [kodePairing, setKodePairing] = useState('');
  const [error, setError] = useState('');
  const [terhubung, setTerhubung] = useState(() =>
    ambilTokenSmartboard() ? ambilSmartboard() : null,
  );
  const [memproses, setMemproses] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMemproses(true);
    try {
      const data = await pairingSmartboard(kodePairing);
      setTerhubung(data.smartboard);
      navigate('/arena/beranda', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setMemproses(false);
    }
  }

  function putuskan() {
    keluarSmartboard();
    setTerhubung(null);
    setKodePairing('');
  }

  return (
    <section className="arena-card">
      <p className="eyebrow light">DOLAN Arena</p>
      <h1>{terhubung ? 'Smartboard terhubung' : 'Hubungkan smartboard'}</h1>
      {terhubung ? (
        <>
          <p>{terhubung.nama} siap dipakai untuk arena.</p>
          <div className="arena-ready">Terhubung</div>
          <div className="arena-login-actions">
            <Link className="button primary" to="/arena/beranda">
              Buka Beranda Arena
            </Link>
            <button type="button" className="button ghost" onClick={putuskan}>
              Ganti Smartboard
            </button>
          </div>
        </>
      ) : (
        <>
          <p>Masukkan kode pairing smartboard yang tersimpan di database.</p>
          <form className="form arena-form" onSubmit={submit}>
            <label>
              Kode pairing
              <input
                value={kodePairing}
                onChange={(event) => setKodePairing(event.target.value.toUpperCase())}
                autoComplete="one-time-code"
                required
              />
            </label>
            {error && <div className="alert error">{error}</div>}
            <button className="button primary" disabled={memproses}>
              {memproses ? 'Menghubungkan…' : 'Hubungkan'}
            </button>
          </form>
        </>
      )}
      <Link className="text-link light" to="/guru/login">Masuk sebagai guru</Link>
    </section>
  );
}
