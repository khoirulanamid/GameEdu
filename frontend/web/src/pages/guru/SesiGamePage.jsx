import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmModal from '../../components/guru/ConfirmModal.jsx';
import {
  ambilDaftarSesi,
  buatSesi,
  hapusSesi,
  ubahSesi,
} from '../../services/api.js';
import '../../styles/sesi-game.css';

const FILTER = [
  ['', 'Semua'],
  ['berlangsung', 'Berlangsung'],
  ['terjadwal', 'Terjadwal'],
  ['selesai', 'Selesai'],
  ['draf', 'Draf'],
];

const LABEL_STATUS = {
  berlangsung: 'Berlangsung',
  terjadwal: 'Terjadwal',
  selesai: 'Selesai',
  draf: 'Draf',
};

function formatJadwal(value) {
  if (!value) return 'Belum dijadwalkan';
  const tanggal = new Date(value);
  const hariIni = new Date();
  const samaHari = tanggal.toDateString() === hariIni.toDateString();
  const jam = new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(tanggal).replace(':', '.');
  if (samaHari) return `Hari ini, ${jam}`;
  const hariTanggal = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  }).format(tanggal);
  return `${hariTanggal}, ${jam}`;
}

export default function SesiGamePage() {
  const [status, setStatus] = useState('');
  const [semuaSesi, setSemuaSesi] = useState([]);
  const [error, setError] = useState('');
  const [pesan, setPesan] = useState('');
  const [memuat, setMemuat] = useState(true);
  const [sesiAkanDihapus, setSesiAkanDihapus] = useState(null);
  const [memproses, setMemproses] = useState(false);

  const muat = useCallback(async () => {
    setMemuat(true);
    setError('');
    try {
      setSemuaSesi(await ambilDaftarSesi());
    } catch (err) {
      setError(err.message || 'Gagal memuat sesi game.');
    } finally {
      setMemuat(false);
    }
  }, []);

  useEffect(() => {
    muat();
  }, [muat]);

  const jumlah = useMemo(() => ({
    semua: semuaSesi.length,
    berlangsung: semuaSesi.filter((item) => item.status === 'berlangsung').length,
    terjadwal: semuaSesi.filter((item) => item.status === 'terjadwal').length,
    selesai: semuaSesi.filter((item) => item.status === 'selesai').length,
    draf: semuaSesi.filter((item) => item.status === 'draf').length,
  }), [semuaSesi]);

  const sesi = status ? semuaSesi.filter((item) => item.status === status) : semuaSesi;

  async function jalankan(aksi, pesanBerhasil) {
    setMemproses(true);
    setError('');
    setPesan('');
    try {
      await aksi();
      setPesan(pesanBerhasil);
      await muat();
    } catch (err) {
      setError(err.message || 'Tindakan gagal dilakukan.');
    } finally {
      setMemproses(false);
    }
  }

  function payloadSesi(item, perubahan = {}) {
    return {
      nama: item.nama,
      kuisId: item.kuisId,
      kelasId: item.kelasId,
      template: item.template,
      mode: item.mode,
      status: item.status,
      jadwal: item.jadwal,
      ...perubahan,
    };
  }

  const duplikat = (item) => jalankan(
    () => buatSesi(payloadSesi(item, {
      nama: `${item.nama} (salinan)`,
      status: 'draf',
      jadwal: null,
    })),
    `Sesi “${item.nama}” berhasil diduplikat sebagai draf.`,
  );

  const mulaiSekarang = (item) => jalankan(
    () => ubahSesi(item.id, payloadSesi(item, { status: 'berlangsung' })),
    `Sesi “${item.nama}” sekarang berlangsung.`,
  );

  const konfirmasiHapus = () => jalankan(async () => {
    await hapusSesi(sesiAkanDihapus.id);
    setSesiAkanDihapus(null);
  }, 'Sesi berhasil dihapus.');

  function aksiUtama(item) {
    if (item.status === 'berlangsung') {
      const tujuan = item.template === 'rebut_sawah'
        ? `${import.meta.env.VITE_SMARTBOARD_URL || 'http://localhost:5174'}/sawah/${item.kodeRoom}`
        : `${import.meta.env.VITE_SMARTBOARD_URL || 'http://localhost:5174'}/speed/${item.kodeRoom}`;
      return <a className="sesi-aksi-utama hijau" href={tujuan} target="_blank" rel="noreferrer">Buka di smartboard</a>;
    }
    if (item.status === 'terjadwal') {
      return (
        <button type="button" className="sesi-aksi-utama biru-muda" disabled={memproses} onClick={() => mulaiSekarang(item)}>
          Mulai sekarang
        </button>
      );
    }
    if (item.status === 'selesai') {
      return <Link className="sesi-aksi-utama biru-muda" to="/guru/laporan">Lihat laporan</Link>;
    }
    return (
      <Link className="sesi-aksi-utama krem" to={`/guru/sesi/${item.id}/edit`} state={{ sesi: item }}>
        Lanjutkan
      </Link>
    );
  }

  return (
    <div className="sesi-page">
      <header className="sesi-header">
        <div>
          <h1>Sesi game</h1>
          <p>Sesi = kuis + template game + kelas + jadwal. Buka sesi di smartboard saat pelajaran dimulai.</p>
        </div>
        <Link className="sesi-buat-btn" to="/guru/sesi/baru">+ Buat sesi</Link>
      </header>

      <section className="sesi-ringkasan" aria-label="Ringkasan sesi">
        <button type="button" onClick={() => setStatus('berlangsung')}>
          <span className="sesi-angka hijau">{jumlah.berlangsung}</span>
          <span><strong>Berlangsung</strong><small>Sedang dimainkan</small></span>
        </button>
        <button type="button" onClick={() => setStatus('terjadwal')}>
          <span className="sesi-angka biru">{jumlah.terjadwal}</span>
          <span><strong>Terjadwal</strong><small>Siap dimainkan</small></span>
        </button>
        <button type="button" onClick={() => setStatus('draf')}>
          <span className="sesi-angka krem">{jumlah.draf}</span>
          <span><strong>Draf</strong><small>Belum lengkap</small></span>
        </button>
      </section>

      <div className="sesi-filter" aria-label="Filter status sesi">
        {FILTER.map(([value, label]) => (
          <button
            key={value || 'semua'}
            type="button"
            className={status === value ? 'aktif' : ''}
            onClick={() => setStatus(value)}
          >
            {label} ({value ? jumlah[value] : jumlah.semua})
          </button>
        ))}
      </div>

      {error && <div className="sesi-alert error" role="alert">{error}</div>}
      {pesan && <div className="sesi-alert sukses" role="status">{pesan}</div>}

      <section className="sesi-card">
        {memuat ? (
          <p className="sesi-kosong">Memuat sesi…</p>
        ) : sesi.length === 0 ? (
          <div className="sesi-kosong">
            <strong>Belum ada sesi{status ? ` berstatus ${LABEL_STATUS[status].toLowerCase()}` : ''}</strong>
            <p>Buat sesi baru untuk mendapatkan kode room.</p>
          </div>
        ) : (
          <div className="sesi-table-wrap">
            <table className="sesi-table">
              <thead>
                <tr>
                  <th>Sesi</th>
                  <th>Template</th>
                  <th>Kelas</th>
                  <th>Jadwal</th>
                  <th>Status</th>
                  <th aria-label="Aksi" />
                </tr>
              </thead>
              <tbody>
                {sesi.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.nama}</strong>
                      <small>{item.namaKuis} · mode {item.mode === 'arena' ? 'Arena' : 'Latihan'} · Kode {item.kodeRoom}</small>
                    </td>
                    <td>
                      <span className={`sesi-badge template-${item.template}`}>
                        {item.template === 'speed_clash' ? 'Speed Clash' : 'Rebut Sawah'}
                      </span>
                    </td>
                    <td>{item.namaKelas}</td>
                    <td>{formatJadwal(item.jadwal)}</td>
                    <td><span className={`sesi-badge status-${item.status}`}>{LABEL_STATUS[item.status] || item.status}</span></td>
                    <td>
                      <div className="sesi-aksi">
                        {aksiUtama(item)}
                        <Link className="sesi-aksi-kecil" to={`/guru/sesi/${item.id}/edit`} state={{ sesi: item }}>Edit</Link>
                        <button type="button" className="sesi-aksi-kecil" disabled={memproses} onClick={() => duplikat(item)}>Duplikat</button>
                        <button type="button" className="sesi-aksi-kecil hapus" disabled={memproses} onClick={() => setSesiAkanDihapus(item)}>Hapus</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {sesiAkanDihapus && (
        <ConfirmModal
          title="Hapus sesi ini?"
          description="Sesi yang dihapus tidak dapat dikembalikan."
          itemTitle={sesiAkanDihapus.nama}
          itemMeta={`${sesiAkanDihapus.namaKuis} · ${sesiAkanDihapus.namaKelas} · Kode ${sesiAkanDihapus.kodeRoom}`}
          confirmLabel="Hapus Sesi"
          submitting={memproses}
          onBatal={() => setSesiAkanDihapus(null)}
          onKonfirmasi={konfirmasiHapus}
        />
      )}
    </div>
  );
}
