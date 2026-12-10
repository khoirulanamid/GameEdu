import { useEffect, useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  ambilDaftarKuis,
  ambilDetailKuis,
  buatSoal,
  ubahSoal,
} from '../../services/api';
import OpsiInput from '../../components/guru/OpsiInput';
import '../../styles/kuis-soal.css';

const LEVEL_BLOOM = [
  { kode: 'C1', label: 'C1 · Mengingat' },
  { kode: 'C2', label: 'C2 · Memahami' },
  { kode: 'C3', label: 'C3 · Menerapkan' },
  { kode: 'C4', label: 'C4 · Menganalisis' },
  { kode: 'C5', label: 'C5 · Mengevaluasi' },
  { kode: 'C6', label: 'C6 · Mencipta' },
];

function buatOpsiPgKosong() {
  return [
    { huruf: 'A', teks: '', is_kunci: false },
    { huruf: 'B', teks: '', is_kunci: false },
    { huruf: 'C', teks: '', is_kunci: false },
    { huruf: 'D', teks: '', is_kunci: false },
  ];
}

function buatOpsiBsDefault(kunciHuruf = '') {
  return [
    { huruf: 'A', teks: 'Benar', is_kunci: kunciHuruf === 'A' },
    { huruf: 'B', teks: 'Salah', is_kunci: kunciHuruf === 'B' },
  ];
}

function ekstrakOpsiPgDariSoal(opsiList) {
  const peta = new Map((opsiList || []).map((o) => [o.huruf, o]));
  return ['A', 'B', 'C', 'D'].map((huruf) => {
    const item = peta.get(huruf);
    return {
      huruf,
      teks: item?.teks ?? '',
      is_kunci: Boolean(item?.is_kunci),
    };
  });
}

function ekstrakOpsiBsDariSoal(opsiList) {
  const peta = new Map((opsiList || []).map((o) => [o.huruf, o]));
  return [
    {
      huruf: 'A',
      teks: peta.get('A')?.teks || 'Benar',
      is_kunci: Boolean(peta.get('A')?.is_kunci),
    },
    {
      huruf: 'B',
      teks: peta.get('B')?.teks || 'Salah',
      is_kunci: Boolean(peta.get('B')?.is_kunci),
    },
  ];
}

export default function FormSoalPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const kuisIdParam =
    searchParams.get('kuisId') || location.state?.kuisId || '';

  const [daftarKuis, setDaftarKuis] = useState([]);
  const [memuat, setMemuat] = useState(true);
  const [tidakDitemukan, setTidakDitemukan] = useState(false);

  const [kuisId, setKuisId] = useState(kuisIdParam ? String(kuisIdParam) : '');
  const [tipe, setTipe] = useState('pilihan_ganda');
  const [bloom, setBloom] = useState('C3');
  const [kesulitan, setKesulitan] = useState('mudah');
  const [durasiDetik, setDurasiDetik] = useState('30');
  const [teks, setTeks] = useState('');
  const [opsiPg, setOpsiPg] = useState(buatOpsiPgKosong);
  const [opsiBs, setOpsiBs] = useState(() => buatOpsiBsDefault());
  const [jawabanIsian, setJawabanIsian] = useState('');
  const [pembahasan, setPembahasan] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [pesanError, setPesanError] = useState('');

  useEffect(() => {
    let aktif = true;

    async function muatData() {
      setMemuat(true);
      setPesanError('');
      setTidakDitemukan(false);

      try {
        const daftar = await ambilDaftarKuis();
        if (!aktif) return;
        const daftarAman = Array.isArray(daftar) ? daftar : [];
        setDaftarKuis(daftarAman);

        if (!isEditMode) {
          if (kuisIdParam) {
            setKuisId(String(kuisIdParam));
          } else if (daftarAman.length > 0) {
            setKuisId((prev) => prev || String(daftarAman[0].id));
          }
          setMemuat(false);
          return;
        }

        const targetSoalId = Number(id);
        let soalKetemu =
          location.state?.soal &&
          Number(location.state.soal.id) === targetSoalId
            ? location.state.soal
            : null;

        if (!soalKetemu && kuisIdParam) {
          const detail = await ambilDetailKuis(kuisIdParam);
          soalKetemu =
            detail?.soal?.find((s) => Number(s.id) === targetSoalId) ?? null;
        }

        if (!soalKetemu) {
          for (const kuis of daftarAman) {
            const detail = await ambilDetailKuis(kuis.id);
            const kandidat =
              detail?.soal?.find((s) => Number(s.id) === targetSoalId) ?? null;
            if (kandidat) {
              soalKetemu = kandidat;
              break;
            }
          }
        }

        if (!aktif) return;

        if (!soalKetemu) {
          setTidakDitemukan(true);
          setMemuat(false);
          return;
        }

        setKuisId(String(soalKetemu.kuis_id));
        setTipe(soalKetemu.tipe || 'pilihan_ganda');
        setBloom(soalKetemu.bloom || 'C3');
        setKesulitan(soalKetemu.kesulitan || 'mudah');
        setDurasiDetik(String(soalKetemu.durasi_detik ?? 30));
        setTeks(soalKetemu.teks || '');
        setPembahasan(soalKetemu.pembahasan || '');

        if (soalKetemu.tipe === 'benar_salah') {
          setOpsiBs(ekstrakOpsiBsDariSoal(soalKetemu.opsi));
        } else if (soalKetemu.tipe === 'isian') {
          const kunciIsian = (soalKetemu.opsi || []).find((o) => o.is_kunci);
          setJawabanIsian(kunciIsian?.teks ?? '');
        } else {
          setOpsiPg(ekstrakOpsiPgDariSoal(soalKetemu.opsi));
        }
      } catch (err) {
        if (aktif) {
          setPesanError(err.message || 'Gagal memuat data soal.');
        }
      } finally {
        if (aktif) {
          setMemuat(false);
        }
      }
    }

    muatData();
    return () => {
      aktif = false;
    };
  }, [id, isEditMode, kuisIdParam, location.state]);

  const kuisTerpilih = useMemo(
    () => daftarKuis.find((k) => String(k.id) === String(kuisId)),
    [daftarKuis, kuisId],
  );

  const handleUbahTeksOpsiPg = (huruf, nilaiBaru) => {
    setOpsiPg((prev) =>
      prev.map((item) => {
        if (item.huruf !== huruf) return item;
        const teksTrim = nilaiBaru.trim();
        return {
          ...item,
          teks: nilaiBaru,
          is_kunci: teksTrim ? item.is_kunci : false,
        };
      }),
    );
    setPesanError('');
  };

  const handlePilihKunciPg = (huruf) => {
    setOpsiPg((prev) =>
      prev.map((item) => ({
        ...item,
        is_kunci: item.huruf === huruf,
      })),
    );
    setPesanError('');
  };

  const handlePilihKunciBs = (huruf) => {
    setOpsiBs((prev) =>
      prev.map((item) => ({
        ...item,
        is_kunci: item.huruf === huruf,
      })),
    );
    setPesanError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!kuisId) {
      setPesanError('Kuis / bab wajib dipilih.');
      return;
    }
    if (!teks.trim()) {
      setPesanError('Teks soal wajib diisi.');
      return;
    }

    const durasiAngka = Number(durasiDetik);
    if (!Number.isInteger(durasiAngka) || durasiAngka < 5 || durasiAngka > 600) {
      setPesanError('Durasi harus berupa bilangan bulat antara 5 sampai 600 detik.');
      return;
    }

    let opsiPayload;
    if (tipe === 'pilihan_ganda') {
      const semuaTerisi = opsiPg.every((o) => o.teks.trim().length > 0);
      const jumlahKunci = opsiPg.filter((o) => o.is_kunci).length;
      if (!semuaTerisi) {
        setPesanError('Keempat opsi jawaban A–D wajib diisi.');
        return;
      }
      if (jumlahKunci !== 1) {
        setPesanError('Harus ada tepat satu kunci jawaban.');
        return;
      }
      opsiPayload = opsiPg.map((o) => ({
        huruf: o.huruf,
        teks: o.teks.trim(),
        is_kunci: Boolean(o.is_kunci),
      }));
    } else if (tipe === 'benar_salah') {
      const jumlahKunci = opsiBs.filter((o) => o.is_kunci).length;
      if (jumlahKunci !== 1) {
        setPesanError('Harus ada tepat satu kunci jawaban (Benar atau Salah).');
        return;
      }
      opsiPayload = opsiBs.map((o) => ({
        huruf: o.huruf,
        teks: o.teks.trim(),
        is_kunci: Boolean(o.is_kunci),
      }));
    } else {
      if (!jawabanIsian.trim()) {
        setPesanError('Jawaban benar untuk soal isian wajib diisi.');
        return;
      }
      opsiPayload = [
        {
          huruf: 'A',
          teks: jawabanIsian.trim(),
          is_kunci: true,
        },
      ];
    }

    const payload = {
      kuis_id: Number(kuisId),
      tipe,
      teks: teks.trim(),
      bloom,
      kesulitan,
      durasi_detik: durasiAngka,
      pembahasan: pembahasan.trim(),
      opsi: opsiPayload,
    };

    setSubmitting(true);
    setPesanError('');
    try {
      if (isEditMode) {
        await ubahSoal(id, payload);
        navigate('/guru/bank-soal', {
          state: {
            kuisId: Number(kuisId),
            toast: 'Soal berhasil diperbarui!',
          },
        });
      } else {
        await buatSoal(payload);
        navigate('/guru/bank-soal', {
          state: {
            kuisId: Number(kuisId),
            toast: 'Soal berhasil disimpan!',
          },
        });
      }
    } catch (err) {
      setPesanError(err.message || 'Gagal menyimpan soal ke server.');
    } finally {
      setSubmitting(false);
    }
  };

  if (memuat) {
    return (
      <div className="dolan-page">
        <section className="dolan-card dolan-section-card">
          <p className="dolan-muted-text">Memuat formulir soal...</p>
        </section>
      </div>
    );
  }

  if (tidakDitemukan) {
    return (
      <div className="dolan-page">
        <section className="dolan-card dolan-page-header-card">
          <div>
            <h1 className="dolan-page-title">Soal tidak ditemukan</h1>
            <p className="dolan-page-subtitle">
              Soal yang ingin diubah tidak ditemukan atau bukan milik akun guru
              ini.
            </p>
          </div>
          <Link to="/guru/bank-soal" className="dolan-btn-primary">
            Kembali ke Bank Soal
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="dolan-page dolan-form-page">
      <div className="dolan-form-page-header">
        <Link
          to="/guru/bank-soal"
          state={kuisId ? { kuisId: Number(kuisId) } : undefined}
          className="dolan-back-link"
        >
          ← Kembali ke bank soal
        </Link>
        <h1 className="dolan-page-title">
          {isEditMode ? 'Edit soal' : 'Tambah soal'}
        </h1>
      </div>

      <form onSubmit={handleSubmit} className="dolan-form-stack">
        <section className="dolan-card dolan-form-card">
          <h2 className="dolan-section-title">Identitas soal</h2>

          <div className="dolan-form-grid-3">
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-kuis">
                Kuis / Bab
              </label>
              <select
                id="soal-kuis"
                className="dolan-form-input"
                value={kuisId}
                onChange={(e) => {
                  setKuisId(e.target.value);
                  setPesanError('');
                }}
              >
                <option value="">Pilih kuis</option>
                {daftarKuis.map((k) => (
                  <option key={k.id} value={k.id}>
                    {k.judul} ({k.mapel} · {k.bab})
                  </option>
                ))}
              </select>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-mapel-info">
                Mapel &amp; Kelas
              </label>
              <input
                id="soal-mapel-info"
                type="text"
                className="dolan-form-input"
                value={
                  kuisTerpilih
                    ? `${kuisTerpilih.mapel} · Kelas ${kuisTerpilih.kelas_sasaran}`
                    : '-'
                }
                disabled
              />
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-tipe">
                Tipe soal
              </label>
              <select
                id="soal-tipe"
                className="dolan-form-input"
                value={tipe}
                onChange={(e) => {
                  setTipe(e.target.value);
                  setPesanError('');
                }}
              >
                <option value="pilihan_ganda">Pilihan ganda</option>
                <option value="benar_salah">Benar-salah</option>
                <option value="isian">Isian singkat</option>
              </select>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-bloom">
                Level Bloom
              </label>
              <select
                id="soal-bloom"
                className="dolan-form-input"
                value={bloom}
                onChange={(e) => setBloom(e.target.value)}
              >
                {LEVEL_BLOOM.map((item) => (
                  <option key={item.kode} value={item.kode}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-kesulitan">
                Kesulitan
              </label>
              <select
                id="soal-kesulitan"
                className="dolan-form-input"
                value={kesulitan}
                onChange={(e) => setKesulitan(e.target.value)}
              >
                <option value="mudah">Mudah</option>
                <option value="sedang">Sedang</option>
                <option value="sulit">Sulit</option>
              </select>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-durasi">
                Durasi (detik)
              </label>
              <input
                id="soal-durasi"
                type="number"
                min={5}
                max={600}
                className="dolan-form-input"
                value={durasiDetik}
                onChange={(e) => setDurasiDetik(e.target.value)}
              />
            </div>
          </div>
        </section>

        <section className="dolan-card dolan-form-card">
          <h2 className="dolan-section-title">Isi soal</h2>

          <div className="dolan-form-field">
            <label className="dolan-form-label" htmlFor="soal-teks">
              Teks soal
            </label>
            <textarea
              id="soal-teks"
              className="dolan-form-input dolan-form-textarea"
              value={teks}
              onChange={(e) => {
                setTeks(e.target.value);
                setPesanError('');
              }}
              placeholder="Masukkan pertanyaan soal"
            />
          </div>

          {tipe === 'pilihan_ganda' && (
            <OpsiInput
              tipe="pilihan_ganda"
              opsi={opsiPg}
              onChangeTeks={handleUbahTeksOpsiPg}
              onPilihKunci={handlePilihKunciPg}
            />
          )}

          {tipe === 'benar_salah' && (
            <OpsiInput
              tipe="benar_salah"
              opsi={opsiBs}
              onChangeTeks={() => {}}
              onPilihKunci={handlePilihKunciBs}
            />
          )}

          {tipe === 'isian' && (
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-isian">
                Jawaban benar (teks singkat)
              </label>
              <input
                id="soal-isian"
                type="text"
                maxLength={255}
                className="dolan-form-input"
                value={jawabanIsian}
                onChange={(e) => {
                  setJawabanIsian(e.target.value);
                  setPesanError('');
                }}
                placeholder="Masukkan jawaban singkat yang benar"
              />
            </div>
          )}

          <div className="dolan-form-field" style={{ marginBottom: 0 }}>
            <label className="dolan-form-label" htmlFor="soal-pembahasan">
              Pembahasan (tampil setelah jawaban dibuka)
            </label>
            <textarea
              id="soal-pembahasan"
              className="dolan-form-input dolan-form-textarea"
              value={pembahasan}
              onChange={(e) => setPembahasan(e.target.value)}
              placeholder="Penjelasan jawaban benar (opsional)"
            />
          </div>

          {pesanError && (
            <p className="dolan-form-error" role="alert">
              {pesanError}
            </p>
          )}
        </section>

        <div className="dolan-form-actions">
          <Link
            to="/guru/bank-soal"
            state={kuisId ? { kuisId: Number(kuisId) } : undefined}
            className="dolan-btn-secondary"
          >
            Batal
          </Link>
          <button
            type="submit"
            className="dolan-btn-primary"
            disabled={submitting || daftarKuis.length === 0}
          >
            {submitting
              ? 'Menyimpan...'
              : isEditMode
                ? 'Simpan perubahan'
                : 'Simpan soal'}
          </button>
        </div>
      </form>
    </div>
  );
}
