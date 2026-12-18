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
import ConfirmModal from '../../components/guru/ConfirmModal';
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

let nomorFormSoal = 1;
function buatFormSoalKosong() {
  return {
    kunciForm: nomorFormSoal++,
    tipe: 'pilihan_ganda',
    bloom: 'C3',
    kesulitan: 'mudah',
    durasiDetik: '30',
    teks: '',
    opsiPg: buatOpsiPgKosong(),
    opsiBs: buatOpsiBsDefault(),
    jawabanIsian: '',
    pembahasan: '',
    terbuka: true,
  };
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
  const [daftarFormSoal, setDaftarFormSoal] = useState(() => [buatFormSoalKosong()]);

  const [submitting, setSubmitting] = useState(false);
  const [pesanError, setPesanError] = useState('');
  const [soalAkanDihapus, setSoalAkanDihapus] = useState(null);
  const [pesanSalin, setPesanSalin] = useState('');
  const [soalTerpilih, setSoalTerpilih] = useState([]);
  const [konfirmasiHapusBanyak, setKonfirmasiHapusBanyak] = useState(false);

  useEffect(() => {
    if (!pesanSalin) return undefined;
    const timer = setTimeout(() => setPesanSalin(''), 4000);
    return () => clearTimeout(timer);
  }, [pesanSalin]);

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
        setDaftarFormSoal([{
          ...buatFormSoalKosong(),
          tipe: soalKetemu.tipe || 'pilihan_ganda',
          bloom: soalKetemu.bloom || 'C3',
          kesulitan: soalKetemu.kesulitan || 'mudah',
          durasiDetik: String(soalKetemu.durasi_detik ?? 30),
          teks: soalKetemu.teks || '',
          pembahasan: soalKetemu.pembahasan || '',
          opsiPg: ekstrakOpsiPgDariSoal(soalKetemu.opsi),
          opsiBs: ekstrakOpsiBsDariSoal(soalKetemu.opsi),
          jawabanIsian: (soalKetemu.opsi || []).find((o) => o.is_kunci)?.teks ?? '',
        }]);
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

  const ubahFormSoal = (kunciForm, perubahan) => {
    setDaftarFormSoal((prev) => prev.map((item) => (
      item.kunciForm === kunciForm ? { ...item, ...perubahan } : item
    )));
    setPesanError('');
  };

  const handleUbahTeksOpsiPg = (form, huruf, nilaiBaru) => {
    ubahFormSoal(form.kunciForm, {
      opsiPg: form.opsiPg.map((item) => item.huruf === huruf
        ? { ...item, teks: nilaiBaru, is_kunci: nilaiBaru.trim() ? item.is_kunci : false }
        : item),
    });
  };

  const handlePilihKunciPg = (form, huruf) => {
    ubahFormSoal(form.kunciForm, {
      opsiPg: form.opsiPg.map((item) => ({ ...item, is_kunci: item.huruf === huruf })),
    });
  };

  const handlePilihKunciBs = (form, huruf) => {
    ubahFormSoal(form.kunciForm, {
      opsiBs: form.opsiBs.map((item) => ({ ...item, is_kunci: item.huruf === huruf })),
    });
  };

  const tambahSoal = () => {
    setDaftarFormSoal((prev) => [...prev.map((item) => ({ ...item, terbuka: false })), buatFormSoalKosong()]);
    setPesanError('');
  };

  const salinSoal = (form, index) => {
    setDaftarFormSoal((prev) => {
      const posisi = prev.findIndex((item) => item.kunciForm === form.kunciForm);
      const salinan = {
        ...form,
        kunciForm: nomorFormSoal++,
        opsiPg: form.opsiPg.map((item) => ({ ...item })),
        opsiBs: form.opsiBs.map((item) => ({ ...item })),
      };
      return [...prev.slice(0, posisi + 1), salinan, ...prev.slice(posisi + 1)].map((item) => ({ ...item, terbuka: item.kunciForm === salinan.kunciForm }));
    });
  };

  const pindahSoal = (index, arah) => {
    const tujuan = index + arah;
    if (tujuan < 0 || tujuan >= daftarFormSoal.length) return;
    setDaftarFormSoal((prev) => {
      const berikutnya = [...prev];
      [berikutnya[index], berikutnya[tujuan]] = [berikutnya[tujuan], berikutnya[index]];
      return berikutnya;
    });
    setPesanSalin(`Soal ${index + 1} dipindah menjadi Soal ${tujuan + 1}.`);
  };

  const pilihSoal = (kunciForm) => {
    setSoalTerpilih((prev) => prev.includes(kunciForm)
      ? prev.filter((item) => item !== kunciForm)
      : [...prev, kunciForm]);
  };

  const hapusSoalTerpilih = () => {
    const jumlah = soalTerpilih.length;
    setDaftarFormSoal((prev) => {
      const tersisa = prev.filter((item) => !soalTerpilih.includes(item.kunciForm));
      return tersisa.length > 0 ? tersisa : [buatFormSoalKosong()];
    });
    setSoalTerpilih([]);
    setKonfirmasiHapusBanyak(false);
    setPesanSalin(`${jumlah} soal berhasil dihapus.`);
  };

  const hapusSoal = (kunciForm) => {
    setDaftarFormSoal((prev) => prev.length === 1 ? prev : prev.filter((item) => item.kunciForm !== kunciForm));
  };

  const buatPayload = (form, nomor) => {
    if (!form.teks.trim()) throw new Error(`Teks soal ${nomor} wajib diisi.`);
    const durasiAngka = Number(form.durasiDetik);
    if (!Number.isInteger(durasiAngka) || durasiAngka < 5 || durasiAngka > 600) {
      throw new Error(`Durasi soal ${nomor} harus 5 sampai 600 detik.`);
    }
    let opsiPayload;
    if (form.tipe === 'pilihan_ganda') {
      if (!form.opsiPg.every((o) => o.teks.trim())) throw new Error(`Keempat opsi jawaban soal ${nomor} wajib diisi.`);
      if (form.opsiPg.filter((o) => o.is_kunci).length !== 1) throw new Error(`Soal ${nomor} harus punya tepat satu kunci jawaban.`);
      opsiPayload = form.opsiPg;
    } else if (form.tipe === 'benar_salah') {
      if (form.opsiBs.filter((o) => o.is_kunci).length !== 1) throw new Error(`Soal ${nomor} harus punya tepat satu kunci jawaban.`);
      opsiPayload = form.opsiBs;
    } else {
      if (!form.jawabanIsian.trim()) throw new Error(`Jawaban benar soal ${nomor} wajib diisi.`);
      opsiPayload = [{ huruf: 'A', teks: form.jawabanIsian, is_kunci: true }];
    }
    return {
      kuis_id: Number(kuisId),
      tipe: form.tipe,
      teks: form.teks.trim(),
      bloom: form.bloom,
      kesulitan: form.kesulitan,
      durasi_detik: durasiAngka,
      pembahasan: form.pembahasan.trim(),
      opsi: opsiPayload.map((o) => ({ huruf: o.huruf, teks: o.teks.trim(), is_kunci: Boolean(o.is_kunci) })),
    };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!kuisId) return setPesanError('Kuis / bab wajib dipilih.');
    let daftarPayload;
    try {
      daftarPayload = daftarFormSoal.map((form, index) => buatPayload(form, index + 1));
    } catch (err) {
      return setPesanError(err.message);
    }
    setSubmitting(true);
    setPesanError('');
    let tersimpan = 0;
    try {
      if (isEditMode) {
        await ubahSoal(id, daftarPayload[0]);
      } else {
        for (const payload of daftarPayload) {
          await buatSoal(payload);
          tersimpan += 1;
        }
      }
      navigate('/guru/bank-soal', {
        state: {
          kuisId: Number(kuisId),
          toast: isEditMode ? 'Soal berhasil diperbarui!' : `${daftarPayload.length} soal berhasil disimpan!`,
        },
      });
    } catch (err) {
      if (!isEditMode && tersimpan > 0) {
        setDaftarFormSoal((prev) => prev.slice(tersimpan));
        setPesanError(`${tersimpan} soal sudah tersimpan. Soal berikutnya gagal: ${err.message || 'coba lagi.'}`);
      } else {
        setPesanError(err.message || 'Gagal menyimpan soal.');
      }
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
          <h2 className="dolan-section-title">Kuis tujuan</h2>
          <div className="dolan-form-grid-3">
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-kuis">Kuis / Bab</label>
              <select id="soal-kuis" className="dolan-form-input" value={kuisId} onChange={(e) => { setKuisId(e.target.value); setPesanError(''); }}>
                <option value="">Pilih kuis</option>
                {daftarKuis.map((k) => <option key={k.id} value={k.id}>{k.judul} ({k.mapel} · {k.bab})</option>)}
              </select>
            </div>
            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor="soal-mapel-info">Mapel &amp; Kelas</label>
              <input id="soal-mapel-info" type="text" className="dolan-form-input" value={kuisTerpilih ? `${kuisTerpilih.mapel} · Kelas ${kuisTerpilih.kelas_sasaran}` : '-'} disabled />
            </div>
          </div>
        </section>

        {!isEditMode && daftarFormSoal.length > 1 && (
          <section className="dolan-card dolan-bulk-soal-bar">
            <strong>{soalTerpilih.length} soal dipilih</strong>
            <div className="dolan-soal-form-tools">
              <button type="button" className="dolan-btn-secondary" onClick={() => setDaftarFormSoal((prev) => prev.map((item) => ({ ...item, terbuka: false })))}>Ringkas semua</button>
              <button type="button" className="dolan-btn-secondary" onClick={() => setDaftarFormSoal((prev) => prev.map((item) => ({ ...item, terbuka: true })))}>Buka semua</button>
              <button type="button" className="dolan-btn-secondary" onClick={() => setSoalTerpilih(daftarFormSoal.map((item) => item.kunciForm))}>Pilih semua</button>
              <button type="button" className="dolan-btn-secondary" onClick={() => setSoalTerpilih([])} disabled={soalTerpilih.length === 0}>Batal pilih</button>
              <button type="button" className="dolan-btn-danger" onClick={() => setKonfirmasiHapusBanyak(true)} disabled={soalTerpilih.length === 0}>Hapus terpilih</button>
            </div>
          </section>
        )}

        {daftarFormSoal.map((form, index) => (
          <section className="dolan-card dolan-form-card" key={form.kunciForm}>
            <div className="dolan-soal-form-header">
              <div>
                <h2 className="dolan-section-title">Soal {index + 1}</h2>
                {!form.terbuka && <p className="dolan-soal-ringkasan">{form.teks.trim() || 'Soal belum diisi'}</p>}
              </div>
              {!isEditMode && (
                <div className="dolan-soal-form-tools">
                  <button type="button" className="dolan-btn-secondary" onClick={() => ubahFormSoal(form.kunciForm, { terbuka: !form.terbuka })}>{form.terbuka ? 'Ringkas' : 'Buka'}</button>
                  <label className="dolan-pilih-soal"><input type="checkbox" checked={soalTerpilih.includes(form.kunciForm)} onChange={() => pilihSoal(form.kunciForm)} /> Pilih</label>
                  <button type="button" className="dolan-btn-secondary" onClick={() => pindahSoal(index, -1)} disabled={index === 0}>↑ Naik</button>
                  <button type="button" className="dolan-btn-secondary" onClick={() => pindahSoal(index, 1)} disabled={index === daftarFormSoal.length - 1}>↓ Turun</button>
                  <button type="button" className="dolan-btn-secondary" onClick={() => salinSoal(form, index)}>Salin soal</button>
                  <button type="button" className="dolan-btn-danger" onClick={() => setSoalAkanDihapus({ form, nomor: index + 1 })} disabled={daftarFormSoal.length === 1}>Hapus soal</button>
                </div>
              )}
            </div>

            {form.terbuka && (<>
            <div className="dolan-form-grid-3">
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor={`soal-tipe-${form.kunciForm}`}>Tipe soal</label>
                <select id={`soal-tipe-${form.kunciForm}`} className="dolan-form-input" value={form.tipe} onChange={(e) => ubahFormSoal(form.kunciForm, { tipe: e.target.value })}>
                  <option value="pilihan_ganda">Pilihan ganda</option>
                  <option value="benar_salah">Benar-salah</option>
                  <option value="isian">Isian singkat</option>
                </select>
              </div>
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor={`soal-bloom-${form.kunciForm}`}>Level Bloom</label>
                <select id={`soal-bloom-${form.kunciForm}`} className="dolan-form-input" value={form.bloom} onChange={(e) => ubahFormSoal(form.kunciForm, { bloom: e.target.value })}>
                  {LEVEL_BLOOM.map((item) => <option key={item.kode} value={item.kode}>{item.label}</option>)}
                </select>
              </div>
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor={`soal-kesulitan-${form.kunciForm}`}>Kesulitan</label>
                <select id={`soal-kesulitan-${form.kunciForm}`} className="dolan-form-input" value={form.kesulitan} onChange={(e) => ubahFormSoal(form.kunciForm, { kesulitan: e.target.value })}>
                  <option value="mudah">Mudah</option>
                  <option value="sedang">Sedang</option>
                  <option value="sulit">Sulit</option>
                </select>
              </div>
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor={`soal-durasi-${form.kunciForm}`}>Durasi (detik)</label>
                <input id={`soal-durasi-${form.kunciForm}`} type="number" min={5} max={600} className="dolan-form-input" value={form.durasiDetik} onChange={(e) => ubahFormSoal(form.kunciForm, { durasiDetik: e.target.value })} />
              </div>
            </div>

            <div className="dolan-form-field">
              <label className="dolan-form-label" htmlFor={`soal-teks-${form.kunciForm}`}>Teks soal</label>
              <textarea id={`soal-teks-${form.kunciForm}`} className="dolan-form-input dolan-form-textarea" value={form.teks} onChange={(e) => ubahFormSoal(form.kunciForm, { teks: e.target.value })} placeholder={`Masukkan pertanyaan soal ${index + 1}`} />
            </div>

            {form.tipe === 'pilihan_ganda' && (
              <OpsiInput tipe="pilihan_ganda" opsi={form.opsiPg} onChangeTeks={(huruf, nilai) => handleUbahTeksOpsiPg(form, huruf, nilai)} onPilihKunci={(huruf) => handlePilihKunciPg(form, huruf)} />
            )}
            {form.tipe === 'benar_salah' && (
              <OpsiInput tipe="benar_salah" opsi={form.opsiBs} onChangeTeks={() => {}} onPilihKunci={(huruf) => handlePilihKunciBs(form, huruf)} />
            )}
            {form.tipe === 'isian' && (
              <div className="dolan-form-field">
                <label className="dolan-form-label" htmlFor={`soal-isian-${form.kunciForm}`}>Jawaban benar (teks singkat)</label>
                <input id={`soal-isian-${form.kunciForm}`} type="text" maxLength={255} className="dolan-form-input" value={form.jawabanIsian} onChange={(e) => ubahFormSoal(form.kunciForm, { jawabanIsian: e.target.value })} placeholder="Masukkan jawaban singkat yang benar" />
              </div>
            )}

            <div className="dolan-form-field" style={{ marginBottom: 0 }}>
              <label className="dolan-form-label" htmlFor={`soal-pembahasan-${form.kunciForm}`}>Pembahasan (tampil setelah jawaban dibuka)</label>
              <textarea id={`soal-pembahasan-${form.kunciForm}`} className="dolan-form-input dolan-form-textarea" value={form.pembahasan} onChange={(e) => ubahFormSoal(form.kunciForm, { pembahasan: e.target.value })} placeholder="Penjelasan jawaban benar (opsional)" />
            </div>
            </>)}
          </section>
        ))}

        {!isEditMode && (
          <button type="button" className="dolan-btn-secondary dolan-tambah-soal-btn" onClick={tambahSoal}>+ Tambah soal</button>
        )}

        {pesanError && <p className="dolan-form-error" role="alert">{pesanError}</p>}

        <div className="dolan-form-actions">
          <Link to="/guru/bank-soal" state={kuisId ? { kuisId: Number(kuisId) } : undefined} className="dolan-btn-secondary">Batal</Link>
          <button type="submit" className="dolan-btn-primary" disabled={submitting || daftarKuis.length === 0}>
            {submitting ? 'Menyimpan...' : isEditMode ? 'Simpan perubahan' : `Simpan ${daftarFormSoal.length} soal`}
          </button>
        </div>
      </form>

      {pesanSalin && (
        <div className="dolan-toast" role="status">
          <span className="dolan-toast-icon">✓</span>
          <span>{pesanSalin}</span>
          <button type="button" className="dolan-toast-close" onClick={() => setPesanSalin('')} aria-label="Tutup pemberitahuan">×</button>
        </div>
      )}

      {konfirmasiHapusBanyak && (
        <ConfirmModal
          title={`Hapus ${soalTerpilih.length} soal?`}
          description="Semua soal yang dipilih akan dihapus dari daftar yang sedang kamu buat."
          warningText="Isi soal yang dihapus tidak bisa dikembalikan."
          confirmLabel={`Hapus ${soalTerpilih.length} soal`}
          onBatal={() => setKonfirmasiHapusBanyak(false)}
          onKonfirmasi={hapusSoalTerpilih}
        />
      )}

      {soalAkanDihapus && (
        <ConfirmModal
          title={`Hapus Soal ${soalAkanDihapus.nomor}?`}
          description="Soal ini akan dihapus dari daftar yang sedang kamu buat."
          itemTitle={soalAkanDihapus.form.teks.trim() || 'Soal belum diisi'}
          warningText="Isi soal ini tidak bisa dikembalikan setelah dihapus."
          confirmLabel="Hapus soal"
          onBatal={() => setSoalAkanDihapus(null)}
          onKonfirmasi={() => {
            hapusSoal(soalAkanDihapus.form.kunciForm);
            setSoalAkanDihapus(null);
          }}
        />
      )}
    </div>
  );
}
