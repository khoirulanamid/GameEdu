import { useEffect, useState } from 'react';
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

export default function SoalTable({ soalList, kuisId, onHapus }) {
  const [halaman, setHalaman] = useState(1);
  const totalHalaman = Math.max(1, Math.ceil(soalList.length / SOAL_PER_HALAMAN));
  const halamanAktif = Math.min(halaman, totalHalaman);
  const awal = (halamanAktif - 1) * SOAL_PER_HALAMAN;
  const soalHalaman = soalList.slice(awal, awal + SOAL_PER_HALAMAN);

  useEffect(() => {
    setHalaman(1);
  }, [kuisId]);

  useEffect(() => {
    if (halaman > totalHalaman) setHalaman(totalHalaman);
  }, [halaman, totalHalaman]);

  return (
    <>
    <div className="dolan-table-responsive">
      <table className="dolan-soal-table">
        <thead>
          <tr>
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
    {soalList.length > SOAL_PER_HALAMAN && (
      <div className="dolan-pagination">
        <span>Menampilkan {awal + 1}–{Math.min(awal + SOAL_PER_HALAMAN, soalList.length)} dari {soalList.length} soal</span>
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
