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
      const data = await loginGuru(email, password);
      navigate(data.guru?.peran === 'admin' ? '/admin' : '/guru', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setMemproses(false);
    }
  }

  return (
    <main className="login-shell">
      <section className="login-card">
        <div className="login-brand">
          <div className="brand-logo" aria-hidden="true">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <rect x="3" y="3" width="8" height="8" rx="2.5" fill="#F8B878" />
              <rect x="13" y="3" width="8" height="8" rx="2.5" fill="#DCE4FF" />
              <rect x="3" y="13" width="8" height="8" rx="2.5" fill="#5BE3B8" />
              <rect x="13" y="13" width="8" height="8" rx="2.5" fill="#F598CB" />
            </svg>
          </div>
          <span className="login-brand-copy">
            <span className="brand-title">GameEdu</span>
            <span className="brand-subtitle">Dashboard Guru</span>
          </span>
        </div>
        <h1>Masuk ke GameEdu</h1>
        <p>Gunakan akun admin atau guru yang terdaftar.</p>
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
        <a className="text-link" href={import.meta.env.VITE_SMARTBOARD_URL || 'http://localhost:5174'}>Buka arena smartboard</a>
      </section>
    </main>
  );
}
