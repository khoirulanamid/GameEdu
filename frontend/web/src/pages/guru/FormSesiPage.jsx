import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ambilDaftarKelas,
  ambilDaftarKuis,
  buatSesi,
  ubahSesi,
} from '../../services/api.js';
import { ambilPreferensiLokal } from '../../utils/preferensiLokal.js';
import '../../styles/sesi-game.css';

function nilaiJadwal(value) {
  if (!value) return '';
  const tanggal = new Date(value);
  const lokal = new Date(tanggal.getTime() - tanggal.getTimezoneOffset() * 60000);
  return lokal.toISOString().slice(0, 16);
}

const TEMPLATE = [
  {
    nilai: 'speed_clash',
    nama: 'Speed Clash',
    label: 'MVP',
    deskripsi: 'Tercepat menjawab benar dapat poin terbanyak. Buzzer di HP siswa.',
    meta: 'C1–C2 · individu',
  },
  {
    nilai: 'rebut_sawah',
    nama: 'Rebut Sawah',
    label: 'Bonus',
    deskripsi: 'Tim merebut petak papan di smartboard. Petak sulit bernilai lebih tinggi.',
    meta: 'C2–C3 · tim',
  },
];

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
    mode: sesiLama?.mode || ambilPreferensiLokal().modeDefault || 'latihan',
    batasSalah: sesiLama?.batasSalah ?? 3,
    durasiSoalDetik: sesiLama?.durasiSoalDetik ?? '',
    status: sesiLama?.status || 'draf',
    jadwal: nilaiJadwal(sesiLama?.jadwal),
  });
  const [daftarKuis, setDaftarKuis] = useState([]);
  const [daftarKelas, setDaftarKelas] = useState([]);
  const [error, setError] = useState('');
  const [memproses, setMemproses] = useState(false);
  const [tampilkanTambahan, setTampilkanTambahan] = useState(Boolean(sesiLama?.nama || sesiLama?.jadwal));

  useEffect(() => {
    let aktif = true;
    Promise.all([ambilDaftarKuis(), ambilDaftarKelas()])
      .then(([kuis, kelas]) => {
        if (!aktif) return;
        setDaftarKuis(kuis);
        setDaftarKelas(kelas);
      })
      .catch((err) => {
        if (aktif) setError(err.message || 'Gagal memuat pilihan sesi.');
      });
    return () => {
      aktif = false;
    };
  }, []);

  const kuisTerpilih = useMemo(
    () => daftarKuis.find((kuis) => String(kuis.id) === String(form.kuisId)),
    [daftarKuis, form.kuisId],
  );
  const kelasTerpilih = useMemo(
    () => daftarKelas.find((kelas) => String(kelas.id) === String(form.kelasId)),
    [daftarKelas, form.kelasId],
  );
  const kuisKelasTerpilih = useMemo(() => {
    if (!kelasTerpilih) return [];
    return daftarKuis.filter(
      (kuis) => String(kuis.kelas_sasaran || '').trim() === String(kelasTerpilih.nama || '').trim()
        || String(kuis.id) === String(form.kuisId),
    );
  }, [daftarKuis, kelasTerpilih, form.kuisId]);
  const templateTerpilih = TEMPLATE.find((item) => item.nilai === form.template);
  const jumlahSoal = Number(kuisTerpilih?.jumlah_soal ?? 0);

  function ubahField(event) {
    const { name, value } = event.target;
    setForm((sebelumnya) => {
      if (name !== 'kelasId') return { ...sebelumnya, [name]: value };
      const kelas = daftarKelas.find((item) => String(item.id) === String(value));
      const kuisMasihCocok = daftarKuis.some(
        (kuis) => String(kuis.id) === String(sebelumnya.kuisId)
          && String(kuis.kelas_sasaran || '').trim() === String(kelas?.nama || '').trim(),
      );
      return { ...sebelumnya, kelasId: value, kuisId: kuisMasihCocok ? sebelumnya.kuisId : '' };
    });
  }

  function pilih(nama, nilai) {
    setForm((sebelumnya) => ({ ...sebelumnya, [nama]: nilai }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMemproses(true);
    const payload = {
      ...form,
      nama: form.nama.trim() || kuisTerpilih?.judul || 'Sesi game',
      batasSalah: Number(form.batasSalah),
      durasiSoalDetik: form.durasiSoalDetik === '' ? null : Number(form.durasiSoalDetik),
      kuisId: Number(form.kuisId),
      kelasId: Number(form.kelasId),
      status: sesiLama?.status === 'selesai' ? 'selesai' : form.jadwal ? 'terjadwal' : 'berlangsung',
      jadwal: form.jadwal ? new Date(form.jadwal).toISOString() : null,
    };
    try {
      if (modeEdit) await ubahSesi(id, payload);
      else await buatSesi(payload);
      navigate('/guru/sesi');
    } catch (err) {
      setError(err.message || 'Gagal menyimpan sesi.');
    } finally {
      setMemproses(false);
    }
  }

  if (modeEdit && !sesiLama) {
    return (
      <section className="sesi-card sesi-kosong">
        <strong>Data sesi tidak tersedia</strong>
        <p>Buka halaman ubah dari daftar sesi supaya data awal terbawa.</p>
        <Link className="sesi-buat-btn" to="/guru/sesi">Kembali ke daftar sesi</Link>
      </section>
    );
  }

  return (
    <div className="buat-sesi-page">
      <Link className="buat-sesi-kembali" to="/guru/sesi">← Kembali ke sesi game</Link>
      <h1>{modeEdit ? 'Ubah sesi game' : 'Buat sesi game'}</h1>

      <form onSubmit={submit} className="buat-sesi-form">
        <section className="buat-sesi-card">
          <h2>1 · Pilih materi</h2>
          <div className="buat-sesi-grid tiga">
            <label>
              Kelas
              <select name="kelasId" value={form.kelasId} onChange={ubahField} required>
                <option value="">Pilih kelas</option>
                {daftarKelas.map((kelas) => (
                  <option key={kelas.id} value={kelas.id}>{kelas.nama}</option>
                ))}
              </select>
            </label>
            <label>
              Bab
              <select name="kuisId" value={form.kuisId} onChange={ubahField} required disabled={!form.kelasId}>
                <option value="">{!form.kelasId ? 'Pilih kelas dulu' : kuisKelasTerpilih.length === 0 ? 'Belum ada bab untuk kelas ini' : 'Pilih bab / kuis'}</option>
                {kuisKelasTerpilih.map((kuis) => (
                  <option key={kuis.id} value={kuis.id}>
                    {kuis.bab ? `${kuis.bab} · ${kuis.judul}` : kuis.judul}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Jumlah soal
              <input type="number" value={jumlahSoal} readOnly aria-label="Jumlah soal dalam bab terpilih" />
            </label>
          </div>
          <button type="button" className="buat-sesi-tambahan-toggle" onClick={() => setTampilkanTambahan((prev) => !prev)} aria-expanded={tampilkanTambahan}>
            {tampilkanTambahan ? 'Sembunyikan pilihan tambahan' : 'Pilihan tambahan: nama sesi dan jadwal'}
          </button>
          {tampilkanTambahan && (
            <div className="buat-sesi-grid tambahan">
              <label>
                Nama sesi <small>(tidak wajib)</small>
                <input name="nama" value={form.nama} onChange={ubahField} placeholder="Contoh: Pemanasan Bab 3" />
              </label>
              <label>
                Jadwal <small>(kosongkan jika langsung dimainkan)</small>
                <input name="jadwal" type="datetime-local" value={form.jadwal} onChange={ubahField} />
              </label>
            </div>
          )}
        </section>

        <section className="buat-sesi-card">
          <h2>2 · Pilih template game</h2>
          <div className="buat-sesi-template-grid">
            {TEMPLATE.map((item) => (
              <button
                key={item.nilai}
                type="button"
                className={form.template === item.nilai ? 'buat-sesi-template aktif' : 'buat-sesi-template'}
                onClick={() => pilih('template', item.nilai)}
                aria-pressed={form.template === item.nilai}
              >
                <span className="buat-sesi-template-judul">
                  <strong>{item.nama}</strong>
                  <small>{item.label}</small>
                </span>
                <span>{item.deskripsi}</span>
                <b>{item.meta}</b>
              </button>
            ))}
            <button type="button" className="buat-sesi-template nonaktif" disabled>
              <span className="buat-sesi-template-judul">
                <strong>Coin Wager</strong>
                <small>Semester depan</small>
              </span>
              <span>Siswa mempertaruhkan koin sesuai keyakinan sebelum jawaban dibuka.</span>
              <b>C4–C5 · metakognisi</b>
            </button>
          </div>
        </section>

        <section className="buat-sesi-card">
          <h2>3 · Mode permainan</h2>
          <div className="buat-sesi-mode">
            <button
              type="button"
              className={form.mode === 'latihan' ? 'aktif' : ''}
              onClick={() => pilih('mode', 'latihan')}
              aria-pressed={form.mode === 'latihan'}
            >
              Latihan · semua siswa main sampai akhir
            </button>
            <button
              type="button"
              className={form.mode === 'arena' ? 'aktif' : ''}
              onClick={() => pilih('mode', 'arena')}
              aria-pressed={form.mode === 'arena'}
            >
              Arena · eliminasi + revival
            </button>
          </div>
          <label style={{ display: 'grid', gap: 6, marginTop: 14, maxWidth: 360 }}>
            Waktu menjawab tiap soal (detik)
            <input type="number" name="durasiSoalDetik" min="5" max="600" placeholder="Kosong = ikut waktu tiap soal" value={form.durasiSoalDetik} onChange={ubahField} />
            <small>Diisi berarti semua soal di sesi ini waktunya sama, misalnya 20 detik. Dikosongkan berarti memakai waktu yang diatur di tiap soal Bank Soal.</small>
          </label>
          {form.mode === 'arena' && (
            <label style={{ display: 'grid', gap: 6, marginTop: 14, maxWidth: 360 }}>
              Tereliminasi sesudah salah berapa kali?
              <select name="batasSalah" value={form.batasSalah} onChange={ubahField}>
                <option value={0}>Tidak ada eliminasi</option>
                {[1,2,3,4,5].map((n) => <option key={n} value={n}>Salah {n} kali</option>)}
              </select>
              <small>Sendiri: bisa tebus 1.000 poin sekali. Tim: teman dihidupkan tim, poin petak separuh.</small>
            </label>
          )}
        </section>

        {error && <div className="sesi-alert error" role="alert">{error}</div>}

        <section className="buat-sesi-ringkasan">
          <p>
            Siap: <strong>{templateTerpilih?.nama}</strong> · mode {form.mode === 'arena' ? 'Arena' : 'Latihan'}
            {kuisTerpilih ? <> · {jumlahSoal} soal {kuisTerpilih.bab || kuisTerpilih.judul}</> : ' · pilih bab terlebih dahulu'}
          </p>
          <button type="submit" disabled={memproses}>
            {memproses ? 'Menyimpan…' : modeEdit ? 'Simpan perubahan' : 'Tampilkan di smartboard'}
          </button>
        </section>
      </form>
    </div>
  );
}
