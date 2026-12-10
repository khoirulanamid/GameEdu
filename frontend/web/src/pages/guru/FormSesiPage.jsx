import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  buatSesi,
  ubahSesi,
} from '../../services/api.js';

function nilaiJadwal(value) {
  if (!value) return '';
  const tanggal = new Date(value);
  const lokal = new Date(tanggal.getTime() - tanggal.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 16);
}

export default function FormSesiPage() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const sesiLama = location.state?.sesi;
  const modeEdit = Boolean(id);

  const [form, setForm] = useState({
    nama: sesiLama?.nama || '',
    kuisId: sesiLama?.kuisId || '',
    kelasId: sesiLama?.kelasId || '',
    template: sesiLama?.template || 'speed_clash',
    mode: sesiLama?.mode || 'latihan',
    status: sesiLama?.status || 'draf',
    jadwal: nilaiJadwal(sesiLama?.jadwal),
  });
  const [daftarKuis, setDaftarKuis] = useState([]);
  const [daftarKelas, setDaftarKelas] = useState([]);
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);

  useEffect(() => {
    let aktif = true;
    Promise.all([ambilDaftarKuis(), ambilDaftarKelas()])
      .then(([kuis, kelas]) => {
        if (!aktif) return;
        setDaftarKuis(kuis);
        setDaftarKelas(kelas);
      })
      .catch((err) => {
        if (aktif) setError(err.message);
      });
    return () => {
      aktif = false;
    };
  }, []);

  function ubahField(event) {
    setForm((sebelumnya) => ({ ...sebelumnya, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMemproses(true);
    const payload = {
      ...form,
      kuisId: Number(form.kuisId),
      kelasId: Number(form.kelasId),
      jadwal: form.jadwal ? new Date(form.jadwal).toISOString() : null,
    };
    try {
      if (modeEdit) await ubahSesi(id, payload);
      else await buatSesi(payload);
      navigate('/guru/sesi-game');
    } catch (err) {
      setError(err.message);
    } finally {
      setMemproses(false);
    }
  }

  if (modeEdit && !sesiLama) {
    return (
      <section className="card empty">
        <strong>Data sesi tidak tersedia</strong>
        <p>Buka halaman ubah dari daftar sesi supaya data awal terbawa.</p>
        <Link className="button primary" to="/guru/sesi-game">Kembali ke daftar sesi</Link>
      </section>
    );
  }

  return (
    <>
      <header className="page-header">
        <div>
          <p className="eyebrow">Sesi Game</p>
          <h1>{modeEdit ? 'Ubah sesi' : 'Buat sesi'}</h1>
          <p>Kode room dibuat otomatis oleh API saat sesi baru disimpan.</p>
        </div>
      </header>
      <section className="card form-card">
        <form className="form" onSubmit={submit}>
          <label>
            Nama sesi
            <input name="nama" value={form.nama} onChange={ubahField} required />
          </label>
          <div className="form-grid">
            <label>
              Kuis
              <select name="kuisId" value={form.kuisId} onChange={ubahField} required>
                <option value="">Pilih kuis</option>
                {daftarKuis.map((kuis) => (
                  <option key={kuis.id} value={kuis.id}>
                    {kuis.judul}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Kelas
              <select name="kelasId" value={form.kelasId} onChange={ubahField} required>
                <option value="">Pilih kelas</option>
                {daftarKelas.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>
                    {kelas.nama}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="form-grid">
            <label>
              Template
              <select name="template" value={form.template} onChange={ubahField}>
                <option value="speed_clash">Speed Clash</option>
                <option value="rebut_sawah">Rebut Sawah</option>
              </select>
            </label>
            <label>
              Mode
              <select name="mode" value={form.mode} onChange={ubahField}>
                <option value="latihan">Latihan</option>
                <option value="arena">Arena</option>
              </select>
            </label>
          </div>
          <div className="form-grid">
            <label>
              Status
              <select name="status" value={form.status} onChange={ubahField}>
                <option value="draf">Draf</option>
                <option value="terjadwal">Terjadwal</option>
                <option value="berlangsung">Berlangsung</option>
                <option value="selesai">Selesai</option>
              </select>
            </label>
            <label>
              Jadwal
              <input name="jadwal" type="datetime-local" value={form.jadwal} onChange={ubahField} />
            </label>
          </div>
          {error && <div className="alert error">{error}</div>}
          <div className="actions">
            <Link className="button" to="/guru/sesi-game">Batal</Link>
            <button className="button primary" disabled={memproses}>
              {memproses ? 'Menyimpan…' : 'Simpan sesi'}
            </button>
          </div>
        </form>
      </section>
    </>
  );
}
