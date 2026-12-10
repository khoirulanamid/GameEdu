import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { loginGuru } from '../../services/api.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMemproses(true);
    try {
      await loginGuru(email, password);
      navigate('/guru', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setMemproses(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="brand login-brand">
          <span className="brand-mark">D</span>
          <span>
            <strong>DOLAN</strong>
            <small>Digital Olah Logika Ajar Nusantara</small>
          </span>
        </div>
        <h1>Masuk sebagai guru</h1>
        <p>Gunakan akun guru yang dibuat melalui data awal database.</p>
        <form onSubmit={submit} className="form">
          <label>
            Email
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
              required
            />
          </label>
          <label>
            Kata sandi
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {error && <div className="alert error">{error}</div>}
          <button className="button primary" disabled={memproses}>
            {memproses ? 'Memeriksa…' : 'Masuk'}
          </button>
        </form>
        <Link className="text-link" to="/arena">Buka arena smartboard</Link>
      </section>
    </main>
  );
}
