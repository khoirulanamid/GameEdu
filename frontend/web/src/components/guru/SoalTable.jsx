import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BloomBadge from './BloomBadge';

const LABEL_TIPE = {
  pilihan_ganda: 'Pilihan ganda',
  benar_salah: 'Benar-salah',
  isian: 'Isian singkat',
};

const LABEL_KESULITAN = {
  mudah: 'Mudah',
  sedang: 'Sedang',
  sulit: 'Sulit',
};

function ringkasanKunci(soal) {
  const opsiList = Array.isArray(soal.opsi) ? soal.opsi : [];
  const kunci = opsiList.find((item) => item.is_kunci);
  if (!kunci) return '-';
  if (soal.tipe === 'isian') return kunci.teks;
  return `${kunci.huruf}. ${kunci.teks}`;
}

const SOAL_PER_HALAMAN = 10;

export default function SoalTable({ soalList, kuisId, onHapus, onHapusMassal }) {
  const [halaman, setHalaman] = useState(1);
  const [kataKunci, setKataKunci] = useState('');
  const [filterBloom, setFilterBloom] = useState('semua');
  const [filterTipe, setFilterTipe] = useState('semua');
  const [filterKesulitan, setFilterKesulitan] = useState('semua');
  const [terpilih, setTerpilih] = useState(() => new Set());

  const soalTersaring = useMemo(() => {
    const cari = kataKunci.trim().toLowerCase();
    return soalList.filter((soal) => {
      const cocokCari = !cari || [soal.teks, soal.pembahasan, ringkasanKunci(soal)]
        .some((teks) => String(teks || '').toLowerCase().includes(cari));
      return cocokCari
        && (filterBloom === 'semua' || soal.bloom === filterBloom)
        && (filterTipe === 'semua' || soal.tipe === filterTipe)
        && (filterKesulitan === 'semua' || soal.kesulitan === filterKesulitan);
    });
  }, [soalList, kataKunci, filterBloom, filterTipe, filterKesulitan]);
  const totalHalaman = Math.max(1, Math.ceil(soalTersaring.length / SOAL_PER_HALAMAN));
  const halamanAktif = Math.min(halaman, totalHalaman);
  const awal = (halamanAktif - 1) * SOAL_PER_HALAMAN;
  const soalHalaman = soalTersaring.slice(awal, awal + SOAL_PER_HALAMAN);

  useEffect(() => {
    setHalaman(1);
  }, [kuisId, kataKunci, filterBloom, filterTipe, filterKesulitan]);

  useEffect(() => {
    setTerpilih(new Set());
  }, [kuisId, soalList]);

  const semuaTersaringTerpilih = soalTersaring.length > 0 && soalTersaring.every((s) => terpilih.has(s.id));
  const gantiPilih = (id) => setTerpilih((prev) => {
    const berikut = new Set(prev);
    if (berikut.has(id)) berikut.delete(id); else berikut.add(id);
    return berikut;
  });

  useEffect(() => {
    if (halaman > totalHalaman) setHalaman(totalHalaman);
  }, [halaman, totalHalaman]);

  return (
    <>
    <div className="dolan-soal-filter-bar">
      <input type="search" value={kataKunci} onChange={(e) => setKataKunci(e.target.value)} placeholder="Cari teks soal atau kunci jawaban" aria-label="Cari soal" />
      <select value={filterBloom} onChange={(e) => setFilterBloom(e.target.value)} aria-label="Filter Level Bloom">
        <option value="semua">Semua Bloom</option>
        {['C1','C2','C3','C4','C5','C6'].map((kode) => <option key={kode} value={kode}>{kode}</option>)}
      </select>
      <select value={filterTipe} onChange={(e) => setFilterTipe(e.target.value)} aria-label="Filter tipe soal">
        <option value="semua">Semua tipe</option>
        <option value="pilihan_ganda">Pilihan ganda</option>
        <option value="benar_salah">Benar-salah</option>
        <option value="isian">Isian singkat</option>
      </select>
      <select value={filterKesulitan} onChange={(e) => setFilterKesulitan(e.target.value)} aria-label="Filter kesulitan">
        <option value="semua">Semua kesulitan</option>
        <option value="mudah">Mudah</option>
        <option value="sedang">Sedang</option>
        <option value="sulit">Sulit</option>
      </select>
      {(kataKunci || filterBloom !== 'semua' || filterTipe !== 'semua' || filterKesulitan !== 'semua') && (
        <button type="button" className="dolan-btn-secondary" onClick={() => { setKataKunci(''); setFilterBloom('semua'); setFilterTipe('semua'); setFilterKesulitan('semua'); }}>Reset filter</button>
      )}
    </div>
    <div className="dolan-soal-massal">
      <p className="dolan-soal-filter-count">{soalTersaring.length} dari {soalList.length} soal ditampilkan</p>
      <div className="dolan-soal-massal-aksi">
        <button type="button" className="dolan-btn-danger" disabled={terpilih.size === 0} onClick={() => onHapusMassal([...terpilih])}>
          Hapus terpilih{terpilih.size > 0 ? ` (${terpilih.size})` : ''}
        </button>
        <button type="button" className="dolan-btn-danger" disabled={soalList.length === 0} onClick={() => onHapusMassal(soalList.map((s) => s.id))}>
          Hapus semua soal ({soalList.length})
        </button>
      </div>
    </div>
    {soalTersaring.length === 0 ? (
      <div className="dolan-empty-state">
        <div className="dolan-empty-title">Soal tidak ditemukan</div>
        <p className="dolan-empty-desc">Coba ubah kata pencarian atau filter yang dipilih.</p>
      </div>
    ) : (
    <div className="dolan-table-responsive">
      <table className="dolan-soal-table">
        <thead>
          <tr>
            <th style={{ width: '42px' }}>
              <input type="checkbox" aria-label="Pilih semua soal yang ditampilkan" checked={semuaTersaringTerpilih} onChange={(e) => setTerpilih(e.target.checked ? new Set(soalTersaring.map((s) => s.id)) : new Set())} />
            </th>
            <th style={{ width: '56px' }}>No</th>
            <th>Soal</th>
            <th style={{ width: '92px' }}>Bloom</th>
            <th style={{ width: '140px' }}>Tipe</th>
            <th style={{ width: '110px' }}>Kesulitan</th>
            <th style={{ width: '96px' }}>Durasi</th>
            <th style={{ width: '132px' }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {soalHalaman.map((soal, indexHalaman) => {
            const index = awal + indexHalaman;
            return (
            <tr key={soal.id}>
              <td><input type="checkbox" aria-label={`Pilih soal nomor ${index + 1}`} checked={terpilih.has(soal.id)} onChange={() => gantiPilih(soal.id)} /></td>
              <td className="dolan-soal-no">{index + 1}</td>
              <td>
                <div className="dolan-soal-text">{soal.teks}</div>
                <div className="dolan-soal-kunci">
                  Kunci: {ringkasanKunci(soal)}
                </div>
              </td>
              <td>
                <BloomBadge bloom={soal.bloom} />
              </td>
              <td>{LABEL_TIPE[soal.tipe] ?? soal.tipe}</td>
              <td>
                <span className={`dolan-badge dolan-kesulitan-${soal.kesulitan}`}>
                  {LABEL_KESULITAN[soal.kesulitan] ?? soal.kesulitan}
                </span>
              </td>
              <td>{soal.durasi_detik} dtk</td>
              <td>
                <div className="dolan-table-aksi">
                  <Link
                    to={`/guru/soal/${soal.id}/edit?kuisId=${kuisId}`}
                    state={{ soal, kuisId }}
                    className="dolan-link-edit"
                    aria-label={`Edit soal nomor ${index + 1}`}
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    className="dolan-link-delete"
                    onClick={() => onHapus(soal)}
                    aria-label={`Hapus soal nomor ${index + 1}`}
                  >
                    Hapus
                  </button>
                </div>
              </td>
            </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    )}
    {soalTersaring.length > SOAL_PER_HALAMAN && (
      <div className="dolan-pagination">
        <span>Menampilkan {awal + 1}–{Math.min(awal + SOAL_PER_HALAMAN, soalTersaring.length)} dari {soalTersaring.length} soal</span>
        <div className="dolan-pagination-buttons">
          <button type="button" onClick={() => setHalaman((prev) => Math.max(1, prev - 1))} disabled={halamanAktif === 1} aria-label="Halaman sebelumnya">←</button>
          {Array.from({ length: totalHalaman }, (_, i) => i + 1).map((nomor) => (
            <button key={nomor} type="button" className={nomor === halamanAktif ? 'aktif' : ''} onClick={() => setHalaman(nomor)} aria-label={`Halaman ${nomor}`}>{nomor}</button>
          ))}
          <button type="button" onClick={() => setHalaman((prev) => Math.min(totalHalaman, prev + 1))} disabled={halamanAktif === totalHalaman} aria-label="Halaman berikutnya">→</button>
        </div>
      </div>
    )}
    </>
  );
}
