import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import type { Kuis, Soal } from '@gameedu/types';

interface KuisBaruProps {
  daftarKuis: Kuis[];
  daftarSoal: Soal[];
  onTambah: (kuis: Kuis) => void;
  onEdit: (kuis: Kuis) => void;
}

const DAFTAR_KELAS = ['VII', 'VIII', 'IX'];
const MAPEL_FALLBACK = ['Matematika', 'Biologi', 'Sejarah'];

export default function KuisBaru({ daftarKuis, daftarSoal, onTambah, onEdit }: KuisBaruProps) {
  const navigate = useNavigate();
  const { id } = useParams();
  const kuisAwal = id ? daftarKuis.find((kuis) => kuis.id === id) : undefined;

  const [nama, setNama] = useState(kuisAwal?.nama ?? '');
  const [mapel, setMapel] = useState(kuisAwal?.mapel ?? '');
  const [kelas, setKelas] = useState(kuisAwal?.kelas ?? 'VII');
  const [deskripsi, setDeskripsi] = useState(kuisAwal?.deskripsi ?? '');
  const [error, setError] = useState('');

  // Pilihan mapel diambil dari data yang sudah ada (soal + kuis).
  // Kalau belum ada data mapel sama sekali, pakai tiga mapel contoh.
  const daftarMapel = Array.from(
    new Set([
      ...daftarSoal.map((soal) => soal.mapel),
      ...daftarKuis.map((kuis) => kuis.mapel),
      ...(kuisAwal?.mapel ? [kuisAwal.mapel] : []),
    ]),
  );
  const pilihanMapel = daftarMapel.length > 0 ? daftarMapel : MAPEL_FALLBACK;

  if (id && !kuisAwal) {
    return (
      <div>
        <section className='card page-header-card'>
          <div>
            <h1 className='page-title'>Kuis tidak ditemukan</h1>
            <p className='page-subtitle'>
              Kuis yang mau diedit sudah dihapus atau tautannya salah.
            </p>
          </div>
          <Link to='/bank-soal' className='btn-primary'>
            <span>Kembali ke Bank Soal</span>
          </Link>
        </section>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!nama.trim() || !mapel.trim()) {
      setError('Nama kuis dan mapel harus diisi!');
      return;
    }

    const kuisBaru: Kuis = {
      id: kuisAwal?.id ?? Date.now().toString(),
      nama: nama.trim(),
      mapel,
      kelas,
      deskripsi: deskripsi.trim() || undefined,
      status: kuisAwal?.status ?? 'Draf',
    };

    if (kuisAwal) {
      onEdit(kuisBaru);
      navigate('/bank-soal', { state: { toast: 'Kuis berhasil diubah!' } });
    } else {
      onTambah(kuisBaru);
      navigate('/bank-soal', { state: { toast: 'Kuis berhasil dibuat!' } });
    }
  };

  return (
    <div>
      <section className='card page-header-card'>
        <div>
          <h1 className='page-title'>{kuisAwal ? 'Edit Kuis' : 'Kuis baru'}</h1>
          <p className='page-subtitle'>
            {kuisAwal
              ? 'Ubah isi kuis, lalu simpan perubahannya.'
              : 'Buat kuis baru, yaitu kumpulan soal untuk satu bab.'}
          </p>
        </div>
        <Link to='/bank-soal' className='btn-secondary'>
          <span>Kembali ke Bank Soal</span>
        </Link>
      </section>

      <form onSubmit={handleSubmit} className='card form-card'>
        <div className='form-field'>
          <label className='form-label' htmlFor='nama-kuis'>
            Nama kuis
          </label>
          <input
            id='nama-kuis'
            className='form-input'
            value={nama}
            onChange={(e) => {
              setNama(e.target.value);
              setError('');
            }}
            placeholder='Contoh: Bab 4 · Limit fungsi'
          />
        </div>

        <div className='form-grid-3'>
          <div className='form-field'>
            <label className='form-label' htmlFor='mapel-kuis'>
              Mapel
            </label>
            <select
              id='mapel-kuis'
              className='form-input'
              value={mapel}
              onChange={(e) => {
                setMapel(e.target.value);
                setError('');
              }}
            >
              <option value=''>Pilih mapel</option>
              {pilihanMapel.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className='form-field'>
            <label className='form-label' htmlFor='kelas-kuis'>
              Kelas sasaran
            </label>
            <select
              id='kelas-kuis'
              className='form-input'
              value={kelas}
              onChange={(e) => setKelas(e.target.value)}
            >
              {DAFTAR_KELAS.map((k) => (
                <option key={k} value={k}>
                  Kelas {k}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className='form-field'>
          <label className='form-label' htmlFor='deskripsi-kuis'>
            Deskripsi singkat
          </label>
          <input
            id='deskripsi-kuis'
            className='form-input'
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            placeholder='Tujuan pembelajaran bab ini'
          />
        </div>

        {error && (
          <p className='form-error' role='alert'>
            {error}
          </p>
        )}

        <div className='form-actions'>
          <Link to='/bank-soal' className='btn-secondary'>
            Batal
          </Link>
          <button type='submit' className='btn-primary'>
            Simpan kuis
          </button>
        </div>
      </form>
    </div>
  );
}
