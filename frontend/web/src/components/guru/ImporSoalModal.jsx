import { useMemo, useState } from 'react';
import { imporSoal } from '../../services/api';

const KOLOM = ['Soal', 'Tipe', 'Pilihan A', 'Pilihan B', 'Pilihan C', 'Pilihan D', 'Kunci', 'Bloom', 'Kesulitan', 'Durasi detik', 'Pembahasan', 'Petunjuk'];
const CONTOH = [
  ['Berapa hasil 1/2 + 1/4?', 'pilihan_ganda', '1/4', '2/4', '3/4', '4/4', 'C', 'C2', 'mudah', 30, 'Samakan penyebut: 2/4 + 1/4 = 3/4.', 'Samakan penyebut dulu.'],
  ['Bilangan prima terkecil adalah 2.', 'benar_salah', 'Benar', 'Salah', '', '', 'A', 'C1', 'mudah', 20, '2 adalah bilangan prima terkecil.', ''],
  ['Berapa beda barisan 5, 9, 13, 17?', 'isian', '4', '', '', '', 'A', 'C2', 'mudah', 30, '9 - 5 = 4.', 'Kurangkan dua suku berurutan.'],
];

function teksSel(nilai) {
  return nilai === undefined || nilai === null ? '' : String(nilai).trim();
}

function ubahBaris(baris) {
  const tipeMentah = teksSel(baris.Tipe).toLowerCase().replace(/[\s-]+/g, '_');
  const tipe = tipeMentah === 'pg' ? 'pilihan_ganda' : tipeMentah;
  const kunci = teksSel(baris.Kunci).toUpperCase();
  const pilihan = ['A', 'B', 'C', 'D'].map((huruf) => ({
    huruf,
    teks: teksSel(baris[`Pilihan ${huruf}`]),
    is_kunci: kunci === huruf,
  }));
  let opsi = pilihan;
  if (tipe === 'benar_salah') opsi = pilihan.slice(0, 2);
  if (tipe === 'isian') opsi = [{ huruf: 'A', teks: pilihan[0].teks, is_kunci: true }];
  return {
    teks: teksSel(baris.Soal),
    tipe,
    opsi,
    bloom: teksSel(baris.Bloom).toUpperCase() || 'C2',
    kesulitan: teksSel(baris.Kesulitan).toLowerCase() || 'sedang',
    durasi_detik: Number(baris['Durasi detik']) || 30,
    pembahasan: teksSel(baris.Pembahasan),
    petunjuk: teksSel(baris.Petunjuk),
  };
}

function periksaSoal(soal) {
  if (!soal.teks) return 'Soal kosong';
  if (!['pilihan_ganda', 'benar_salah', 'isian'].includes(soal.tipe)) return 'Tipe harus pilihan_ganda, benar_salah, atau isian';
  if (soal.tipe === 'pilihan_ganda' && soal.opsi.some((o) => !o.teks)) return 'Pilihan A-D wajib diisi';
  if (soal.tipe === 'benar_salah' && soal.opsi.some((o) => !o.teks)) return 'Pilihan A-B wajib diisi';
  if (soal.tipe === 'isian' && !soal.opsi[0].teks) return 'Jawaban isian di Pilihan A wajib diisi';
  if (soal.tipe !== 'isian' && soal.opsi.filter((o) => o.is_kunci).length !== 1) return 'Kunci harus A, B, C, atau D';
  if (!/^C[1-6]$/.test(soal.bloom)) return 'Bloom harus C1 sampai C6';
  if (!['mudah', 'sedang', 'sulit'].includes(soal.kesulitan)) return 'Kesulitan harus mudah, sedang, atau sulit';
  if (soal.durasi_detik < 5 || soal.durasi_detik > 600) return 'Durasi detik harus 5 sampai 600';
  return '';
}

export default function ImporSoalModal({ daftarKuis, kuisTerpilihId, onBatal, onSelesai }) {
  const [kuisId, setKuisId] = useState(kuisTerpilihId || daftarKuis[0]?.id || '');
  const [daftar, setDaftar] = useState([]);
  const [namaFile, setNamaFile] = useState('');
  const [pesan, setPesan] = useState('');
  const [mengimpor, setMengimpor] = useState(false);

  const hasilPeriksa = useMemo(() => daftar.map(periksaSoal), [daftar]);
  const jumlahSalah = hasilPeriksa.filter(Boolean).length;

  async function unduhTemplate() {
    const XLSX = await import('xlsx');
    const lembar = XLSX.utils.aoa_to_sheet([KOLOM, ...CONTOH]);
    lembar['!cols'] = KOLOM.map((k) => ({ wch: k === 'Soal' || k === 'Pembahasan' ? 42 : 16 }));
    const buku = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(buku, lembar, 'Soal');
    const petunjuk = XLSX.utils.aoa_to_sheet([
      ['Cara mengisi template impor soal GameEdu'],
      ['Satu baris adalah satu soal. Jangan ubah nama kolom di baris pertama.'],
      ['Tipe: pilihan_ganda, benar_salah, atau isian.'],
      ['Pilihan ganda: isi Pilihan A sampai D, Kunci isi huruf jawaban benar.'],
      ['Benar salah: isi Pilihan A dan B, Kunci isi A atau B.'],
      ['Isian: jawaban benar ditulis di Pilihan A.'],
      ['Bloom: C1 sampai C6. Kesulitan: mudah, sedang, atau sulit. Durasi detik: 5 sampai 600.'],
      ['Pembahasan dan Petunjuk boleh kosong.'],
    ]);
    petunjuk['!cols'] = [{ wch: 100 }];
    XLSX.utils.book_append_sheet(buku, petunjuk, 'Petunjuk');
    XLSX.writeFile(buku, 'template-impor-soal-gameedu.xlsx');
  }

  async function pilihFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setNamaFile(file.name);
    setPesan('');
    try {
      const XLSX = await import('xlsx');
      const data = await file.arrayBuffer();
      const buku = XLSX.read(data);
      const lembar = buku.Sheets[buku.SheetNames[0]];
      const baris = XLSX.utils.sheet_to_json(lembar, { defval: '' });
      const soal = baris.filter((b) => teksSel(b.Soal)).map(ubahBaris);
      setDaftar(soal);
      if (soal.length === 0) setPesan('Tidak ada soal terbaca. Pastikan memakai template dan kolom Soal terisi.');
    } catch {
      setDaftar([]);
      setPesan('File tidak bisa dibaca. Pakai file Excel .xlsx dari template.');
    }
  }

  async function simpan() {
    if (!kuisId || daftar.length === 0 || jumlahSalah > 0) return;
    setMengimpor(true);
    setPesan('');
    try {
      const hasil = await imporSoal({ kuis_id: Number(kuisId), daftar });
      onSelesai(hasil.jumlah, Number(kuisId));
    } catch (err) {
      setPesan(err.message || 'Impor gagal, coba lagi.');
    } finally {
      setMengimpor(false);
    }
  }

  return (
    <div className="dolan-modal-overlay" onClick={() => !mengimpor && onBatal()} role="dialog" aria-modal="true" aria-label="Impor soal dari Excel">
      <div className="dolan-modal-card dolan-modal-card-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="dolan-modal-title">Impor soal dari Excel</h2>
        <p className="dolan-modal-desc">Unduh template, isi soal di Excel, lalu unggah. Soal tampil dulu untuk diperiksa sebelum disimpan.</p>

        <div className="dolan-form-field">
          <label className="dolan-form-label" htmlFor="impor-kuis">Masukkan ke kuis</label>
          <select id="impor-kuis" className="dolan-form-input" value={kuisId} onChange={(e) => setKuisId(e.target.value)}>
            {daftarKuis.map((kuis) => (
              <option key={kuis.id} value={kuis.id}>{kuis.judul} · {kuis.kelas_sasaran}</option>
            ))}
          </select>
        </div>

        <div className="dolan-impor-aksi">
          <button type="button" className="dolan-btn-secondary" onClick={unduhTemplate}>Unduh template Excel</button>
          <label className="dolan-btn-secondary dolan-impor-file">
            Pilih file Excel
            <input type="file" accept=".xlsx,.xls,.csv" onChange={pilihFile} hidden />
          </label>
          {namaFile && <span className="dolan-muted-text">{namaFile}</span>}
        </div>

        {daftar.length > 0 && (
          <>
            <p className="dolan-muted-text">
              {daftar.length} soal terbaca{jumlahSalah > 0 ? `, ${jumlahSalah} baris perlu diperbaiki` : ', semua siap disimpan'}.
            </p>
            <div className="dolan-impor-tabel-wrap">
              <table className="dolan-impor-tabel">
                <thead><tr><th>Baris</th><th>Soal</th><th>Tipe</th><th>Kunci</th><th>Keterangan</th></tr></thead>
                <tbody>
                  {daftar.map((soal, i) => (
                    <tr key={i} className={hasilPeriksa[i] ? 'salah' : ''}>
                      <td>{i + 2}</td>
                      <td>{soal.teks}</td>
                      <td>{soal.tipe}</td>
                      <td>{soal.opsi.find((o) => o.is_kunci)?.huruf || '-'}</td>
                      <td>{hasilPeriksa[i] || 'Siap'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {pesan && <p className="dolan-form-error" role="alert">{pesan}</p>}

        <div className="dolan-modal-actions">
          <button type="button" className="dolan-btn-secondary" onClick={onBatal} disabled={mengimpor}>Batal</button>
          <button type="button" className="dolan-btn-primary" onClick={simpan} disabled={mengimpor || !kuisId || daftar.length === 0 || jumlahSalah > 0}>
            {mengimpor ? 'Menyimpan...' : `Simpan ${daftar.length || ''} soal`}
          </button>
        </div>
      </div>
    </div>
  );
}
