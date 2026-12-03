import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  Kuis,
  SesiGame as SesiGameItem,
  StatusSesi,
  TemplateGame,
} from '@gameedu/types';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';

interface SesiGameProps {
  daftarSesi: SesiGameItem[];
  daftarKuis: Kuis[];
  onHapusSesi: (id: string) => void;
  onDuplikatSesi: (sesi: SesiGameItem) => void;
  onResetSesi: () => void;
}

type FilterStatus = 'Semua' | StatusSesi;

const STATUS_FILTERS: FilterStatus[] = [
  'Semua',
  'Berlangsung',
  'Terjadwal',
  'Selesai',
  'Draf',
];

function getTemplateBadgeClass(template: TemplateGame): string {
  if (template === 'Speed Clash') return 'badge-template-sc';
  if (template === 'Territory Grid') return 'badge-template-tg';
  return 'badge-template-cw';
}

function getStatusBadgeClass(status: StatusSesi): string {
  if (status === 'Berlangsung') return 'badge-status-berlangsung';
  if (status === 'Terjadwal') return 'badge-status-terjadwal';
  if (status === 'Selesai') return 'badge-status-selesai';
  return 'badge-status-draf';
}

function getPrimaryActionLabel(status: StatusSesi): string {
  if (status === 'Berlangsung') return 'Buka di smartboard';
  if (status === 'Terjadwal') return 'Mulai sekarang';
  if (status === 'Selesai') return 'Lihat laporan';
  return 'Lanjutkan';
}

export default function SesiGame({
  daftarSesi,
  daftarKuis,
  onHapusSesi,
  onDuplikatSesi,
  onResetSesi,
}: SesiGameProps) {
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('Semua');
  const [sesiAkanDihapus, setSesiAkanDihapus] = useState<SesiGameItem | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const petaKuis = useMemo(() => {
    const map = new Map<string, Kuis>();
    for (const kuis of daftarKuis) {
      map.set(kuis.id, kuis);
    }
    return map;
  }, [daftarKuis]);

  const hitunganStatus = useMemo(() => {
    const counts: Record<StatusSesi, number> = {
      Berlangsung: 0,
      Terjadwal: 0,
      Selesai: 0,
      Draf: 0,
    };
    for (const sesi of daftarSesi) {
      counts[sesi.status] += 1;
    }
    return counts;
  }, [daftarSesi]);

  const sesiTersaring = useMemo(() => {
    if (filterStatus === 'Semua') return daftarSesi;
    return daftarSesi.filter((sesi) => sesi.status === filterStatus);
  }, [daftarSesi, filterStatus]);

  const getNamaKuis = (kuisId: string) =>
    petaKuis.get(kuisId)?.nama ?? 'Kuis tidak ditemukan';

  return (
    <div>
      <section className="card page-header-card">
        <div>
          <h1 className="page-title">Sesi game</h1>
          <p className="page-subtitle">
            Sesi = kuis + template game + kelas + jadwal. Buka sesi di smartboard
            saat pelajaran dimulai.
          </p>
        </div>

        <Link to="/sesi-game/baru" className="btn-primary">
          <span>+ Buat sesi</span>
        </Link>
      </section>

      <section className="sesi-summary-grid" aria-label="Ringkasan status sesi">
        <article className="card sesi-summary-card">
          <div className="sesi-summary-num is-berlangsung">
            {hitunganStatus.Berlangsung}
          </div>
          <div>
            <div className="sesi-summary-title">Berlangsung</div>
            <div className="sesi-summary-sub">Sedang dimainkan</div>
          </div>
        </article>

        <article className="card sesi-summary-card">
          <div className="sesi-summary-num is-terjadwal">
            {hitunganStatus.Terjadwal}
          </div>
          <div>
            <div className="sesi-summary-title">Terjadwal</div>
            <div className="sesi-summary-sub">Minggu ini</div>
          </div>
        </article>

        <article className="card sesi-summary-card">
          <div className="sesi-summary-num is-draf">
            {hitunganStatus.Draf}
          </div>
          <div>
            <div className="sesi-summary-title">Draf</div>
            <div className="sesi-summary-sub">Belum lengkap</div>
          </div>
        </article>
      </section>

      <div
        className="sesi-filter-bar"
        role="group"
        aria-label="Filter status sesi"
      >
        {STATUS_FILTERS.map((status) => {
          const jumlah =
            status === 'Semua' ? daftarSesi.length : hitunganStatus[status];
          return (
            <button
              key={status}
              type="button"
              className={`filter-pill ${filterStatus === status ? 'active' : ''}`}
              onClick={() => setFilterStatus(status)}
            >
              {status} ({jumlah})
            </button>
          );
        })}
      </div>

      <section className="card table-card">
        {sesiTersaring.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-title">
              {daftarSesi.length === 0
                ? 'Daftar sesi game masih kosong'
                : `Belum ada sesi berstatus ${filterStatus}`}
            </div>
            <p className="empty-state-desc">
              {daftarSesi.length === 0
                ? 'Buat sesi baru atau muat ulang 5 sesi contoh untuk mulai mencoba.'
                : 'Pilih filter status Semua atau buat sesi game baru untuk kelasmu.'}
            </p>
            {daftarSesi.length === 0 ? (
              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <Link to="/sesi-game/baru" className="btn-primary">
                  + Buat sesi
                </Link>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onResetSesi}
                >
                  Muat Ulang Sesi Contoh
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setFilterStatus('Semua')}
              >
                Tampilkan Semua
              </button>
            )}
          </div>
        ) : (
          <div className="table-responsive">
            <table className="soal-table sesi-table">
              <thead>
                <tr>
                  <th>Sesi</th>
                  <th style={{ width: '150px' }}>Template</th>
                  <th style={{ width: '90px' }}>Kelas</th>
                  <th style={{ width: '170px' }}>Jadwal</th>
                  <th style={{ width: '130px' }}>Status</th>
                  <th style={{ width: '340px' }}>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {sesiTersaring.map((sesi) => {
                  const namaKuis = getNamaKuis(sesi.kuisId);
                  return (
                    <tr key={sesi.id}>
                      <td>
                        <div className="sesi-name">{sesi.nama}</div>
                        <div className="sesi-meta">
                          {namaKuis} · mode {sesi.mode}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`badge ${getTemplateBadgeClass(sesi.template)}`}
                        >
                          {sesi.template}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{sesi.kelas}</td>
                      <td style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                        {sesi.jadwal || 'Belum dijadwalkan'}
                      </td>
                      <td>
                        <span
                          className={`badge ${getStatusBadgeClass(sesi.status)}`}
                        >
                          {sesi.status}
                        </span>
                      </td>
                      <td>
                        <div className="aksi-buttons">
                          <button
                            type="button"
                            className={
                              sesi.status === 'Berlangsung'
                                ? 'btn-mint'
                                : 'btn-action-soft'
                            }
                            onClick={() =>
                              setToastMessage(
                                'Fitur ini aktif setelah backend siap.',
                              )
                            }
                          >
                            {getPrimaryActionLabel(sesi.status)}
                          </button>

                          <Link
                            to={`/sesi-game/edit/${sesi.id}`}
                            className="btn-edit"
                            aria-label={`Edit sesi ${sesi.nama}`}
                          >
                            Edit
                          </Link>

                          <button
                            type="button"
                            className="btn-duplikat"
                            onClick={() => {
                              onDuplikatSesi(sesi);
                              setToastMessage(
                                'Sesi game berhasil diduplikasi.',
                              );
                            }}
                            aria-label={`Duplikat sesi ${sesi.nama}`}
                          >
                            Duplikat
                          </button>

                          <button
                            type="button"
                            className="btn-delete"
                            onClick={() => setSesiAkanDihapus(sesi)}
                            aria-label={`Hapus sesi ${sesi.nama}`}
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
      </section>

      {sesiAkanDihapus && (
        <ConfirmDialog
          title="Hapus sesi ini?"
          description="Sesi game yang dihapus tidak bisa dikembalikan."
          itemTitle={sesiAkanDihapus.nama}
          itemMeta={`${getNamaKuis(sesiAkanDihapus.kuisId)} · ${sesiAkanDihapus.template} · Kelas ${sesiAkanDihapus.kelas}`}
          confirmLabel="Hapus Sesi"
          ariaLabel="Konfirmasi hapus sesi game"
          onBatal={() => setSesiAkanDihapus(null)}
          onKonfirmasi={() => {
            onHapusSesi(sesiAkanDihapus.id);
            setSesiAkanDihapus(null);
            setToastMessage('Sesi game berhasil dihapus.');
          }}
        />
      )}

      {toastMessage && (
        <Toast
          message={toastMessage}
          onClose={() => setToastMessage(null)}
        />
      )}
    </div>
  );
}
