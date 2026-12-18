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

export default function SoalTable({ soalList, kuisId, onHapus }) {
  return (
    <div className="dolan-table-responsive">
      <table className="dolan-soal-table">
        <thead>
          <tr>
            <th style={{ width: '44px' }}>No</th>
            <th>Soal</th>
            <th style={{ width: '76px' }}>Bloom</th>
            <th style={{ width: '116px' }}>Tipe</th>
            <th style={{ width: '96px' }}>Kesulitan</th>
            <th style={{ width: '76px' }}>Durasi</th>
            <th className="dolan-aksi-sticky" style={{ width: '112px' }}>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {soalList.map((soal, index) => (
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
              <td className="dolan-aksi-sticky">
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
