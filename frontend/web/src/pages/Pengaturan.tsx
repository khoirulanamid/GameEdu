import { useState } from 'react';
import ConfirmDialog from '../components/ConfirmDialog';
import Toast from '../components/Toast';
import {
  DAFTAR_MAPEL_UTAMA,
  PengaturanState,
  pengaturanDefault,
} from '../data/pengaturan';
import { bacaPengaturan, simpanPengaturan } from '../lib/storage';

function ambilInisial(nama: string): string {
  const bagian = nama.trim().split(/\s+/).filter(Boolean);
  if (bagian.length === 0) return 'GR';
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

interface ToggleItemProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onToggle,
}: ToggleItemProps) {
  return (
    <div className="toggle-row">
      <div>
        <label htmlFor={id} className="toggle-title" style={{ cursor: 'pointer' }}>
          {title}
        </label>
        <p className="toggle-desc">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        className={`toggle-switch ${checked ? 'on' : ''}`}
        onClick={onToggle}
      >
        <span className="toggle-knob" aria-hidden="true" />
      </button>
    </div>
  );
}

export default function Pengaturan() {
  const [data, setData] = useState<PengaturanState>(() =>
    bacaPengaturan(pengaturanDefault),
  );
  const [profilForm, setProfilForm] = useState(() => data.profil);
  const [errorProfil, setErrorProfil] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [konfirmasiHapusAkun, setKonfirmasiHapusAkun] = useState(false);

  const perbaruiData = (updater: (prev: PengaturanState) => PengaturanState, pesan?: string) => {
    setData((prev) => {
      const berikutnya = updater(prev);
      simpanPengaturan(berikutnya);
      return berikutnya;
    });
    if (pesan) setToastMessage(pesan);
  };

  const handleSimpanProfil = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!profilForm.nama.trim() || !profilForm.email.trim()) {
      setErrorProfil('Nama lengkap dan email wajib diisi.');
      return;
    }
    setErrorProfil('');
    const profilBersih = {
      ...profilForm,
      nama: profilForm.nama.trim(),
      email: profilForm.email.trim(),
      sekolah: profilForm.sekolah.trim(),
    };
    setProfilForm(profilBersih);
    perbaruiData(
      (prev) => ({ ...prev, profil: profilBersih }),
      'Profil guru berhasil disimpan!',
    );
  };

  const inisialGuru = ambilInisial(profilForm.nama);

  return (
    <div>
      <h1 className="pengaturan-page-title">Pengaturan</h1>

      <div className="pengaturan-stack">
        {/* 1. Profil guru */}
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Profil guru</h2>
          </div>

          <div className="profil-avatar-row">
            <div className="profil-avatar" aria-hidden="true">
              {inisialGuru}
            </div>
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                setToastMessage('Fitur ini aktif setelah backend siap.')
              }
            >
              Ganti foto
            </button>
          </div>

          <form onSubmit={handleSimpanProfil} noValidate>
            <div className="form-grid-2">
              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="profil-nama">
                  Nama lengkap
                </label>
                <input
                  id="profil-nama"
                  className="form-input"
                  value={profilForm.nama}
                  onChange={(e) => {
                    setProfilForm((p) => ({ ...p, nama: e.target.value }));
                    setErrorProfil('');
                  }}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="profil-email">
                  Email
                </label>
                <input
                  id="profil-email"
                  type="email"
                  className="form-input"
                  value={profilForm.email}
                  onChange={(e) => {
                    setProfilForm((p) => ({ ...p, email: e.target.value }));
                    setErrorProfil('');
                  }}
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="profil-mapel">
                  Mapel utama
                </label>
                <select
                  id="profil-mapel"
                  className="form-input"
                  value={profilForm.mapel}
                  onChange={(e) =>
                    setProfilForm((p) => ({ ...p, mapel: e.target.value }))
                  }
                >
                  {DAFTAR_MAPEL_UTAMA.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="profil-sekolah">
                  Sekolah
                </label>
                <input
                  id="profil-sekolah"
                  className="form-input"
                  value={profilForm.sekolah}
                  onChange={(e) =>
                    setProfilForm((p) => ({ ...p, sekolah: e.target.value }))
                  }
                />
              </div>
            </div>

            {errorProfil && (
              <p
                className="form-error"
                role="alert"
                style={{ marginTop: '14px', marginBottom: 0 }}
              >
                {errorProfil}
              </p>
            )}

            <div className="pengaturan-profile-actions">
              <button type="submit" className="btn-primary">
                Simpan profil
              </button>
            </div>
          </form>
        </section>

        {/* 2. Smartboard terhubung */}
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Smartboard terhubung</h2>
            <button
              type="button"
              className="btn-mint btn-mint-lg"
              onClick={() =>
                setToastMessage('Fitur ini aktif setelah backend siap.')
              }
            >
              Hubungkan smartboard
            </button>
          </div>

          <div className="smartboard-list">
            {data.smartboard.map((sb) => (
              <div key={sb.id} className="smartboard-item">
                <div className="smartboard-left">
                  <div className="smartboard-icon" aria-hidden="true">
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.1"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect x="2" y="4" width="20" height="13" rx="2" />
                      <path d="M8 21h8" />
                      <path d="M12 17v4" />
                    </svg>
                  </div>
                  <div>
                    <div className="smartboard-name">{sb.nama}</div>
                    <div className="smartboard-meta">{sb.keterangan}</div>
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() =>
                    setToastMessage('Fitur ini aktif setelah backend siap.')
                  }
                >
                  Putuskan
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. Preferensi game */}
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Preferensi game</h2>
          </div>

          <div className="form-grid-2">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="pref-durasi">
                Durasi default per soal
              </label>
              <select
                id="pref-durasi"
                className="form-input"
                value={data.preferensi.durasiDefaultDetik}
                onChange={(e) =>
                  perbaruiData(
                    (prev) => ({
                      ...prev,
                      preferensi: {
                        ...prev.preferensi,
                        durasiDefaultDetik: Number(e.target.value),
                      },
                    }),
                    'Preferensi game disimpan.',
                  )
                }
              >
                <option value={20}>20 detik</option>
                <option value={30}>30 detik</option>
                <option value={45}>45 detik</option>
                <option value={60}>60 detik</option>
              </select>
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="pref-mode">
                Mode default
              </label>
              <select
                id="pref-mode"
                className="form-input"
                value={data.preferensi.modeDefault}
                onChange={(e) =>
                  perbaruiData(
                    (prev) => ({
                      ...prev,
                      preferensi: {
                        ...prev.preferensi,
                        modeDefault: e.target.value as 'Latihan' | 'Arena',
                      },
                    }),
                    'Preferensi game disimpan.',
                  )
                }
              >
                <option value="Latihan">
                  Latihan (semua main sampai akhir)
                </option>
                <option value="Arena">Arena (eliminasi + revival)</option>
              </select>
            </div>
          </div>

          <div className="toggle-list">
            <ToggleRow
              id="toggle-pembahasan"
              title="Tampilkan pembahasan"
              description="Pembahasan muncul di HP siswa setelah jawaban dibuka"
              checked={data.preferensi.tampilkanPembahasan}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    preferensi: {
                      ...prev.preferensi,
                      tampilkanPembahasan: !prev.preferensi.tampilkanPembahasan,
                    },
                  }),
                  'Preferensi game disimpan.',
                )
              }
            />
            <ToggleRow
              id="toggle-suara"
              title="Efek suara di smartboard"
              description="Bunyi saat timer habis dan saat petak direbut"
              checked={data.preferensi.efekSuara}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    preferensi: {
                      ...prev.preferensi,
                      efekSuara: !prev.preferensi.efekSuara,
                    },
                  }),
                  'Preferensi game disimpan.',
                )
              }
            />
            <ToggleRow
              id="toggle-acak"
              title="Acak urutan opsi jawaban"
              description="Mengurangi kecurangan menyontek pilihan huruf"
              checked={data.preferensi.acakOpsi}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    preferensi: {
                      ...prev.preferensi,
                      acakOpsi: !prev.preferensi.acakOpsi,
                    },
                  }),
                  'Preferensi game disimpan.',
                )
              }
            />
          </div>
        </section>

        {/* 4. Keamanan dan notifikasi */}
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Keamanan dan notifikasi</h2>
          </div>

          <div className="form-field" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="keluar-otomatis">
              Keluar otomatis di smartboard
            </label>
            <div className="keamanan-select-row">
              <select
                id="keluar-otomatis"
                className="form-input"
                value={data.keamanan.keluarOtomatisMenit}
                onChange={(e) =>
                  perbaruiData(
                    (prev) => ({
                      ...prev,
                      keamanan: {
                        ...prev.keamanan,
                        keluarOtomatisMenit: Number(e.target.value),
                      },
                    }),
                    'Pengaturan keamanan disimpan.',
                  )
                }
              >
                <option value={15}>15 menit tidak aktif</option>
                <option value={30}>30 menit tidak aktif</option>
                <option value={60}>60 menit tidak aktif</option>
                <option value={0}>Jangan keluar otomatis</option>
              </select>

              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  setToastMessage('Fitur ini aktif setelah backend siap.')
                }
              >
                Ganti kata sandi
              </button>
            </div>
          </div>

          <div className="toggle-list">
            <ToggleRow
              id="toggle-pengingat"
              title="Pengingat sebelum sesi terjadwal"
              description="Notifikasi 15 menit sebelum sesi dimulai"
              checked={data.keamanan.pengingatSesi}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    keamanan: {
                      ...prev.keamanan,
                      pengingatSesi: !prev.keamanan.pengingatSesi,
                    },
                  }),
                  'Pengaturan notifikasi disimpan.',
                )
              }
            />
            <ToggleRow
              id="toggle-ringkasan"
              title="Ringkasan mingguan lewat email"
              description="Rekap capaian kelas setiap Senin pagi"
              checked={data.keamanan.ringkasanMingguan}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    keamanan: {
                      ...prev.keamanan,
                      ringkasanMingguan: !prev.keamanan.ringkasanMingguan,
                    },
                  }),
                  'Pengaturan notifikasi disimpan.',
                )
              }
            />
          </div>
        </section>

        {/* 5. Data dan privasi */}
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Data dan privasi</h2>
          </div>
          <p className="pengaturan-section-desc">
            Data siswa adalah data anak di bawah umur. Simpan seperlunya, sesuai
            UU Perlindungan Data Pribadi.
          </p>

          <div className="toggle-list" style={{ marginTop: 0 }}>
            <ToggleRow
              id="toggle-hapus-data"
              title="Hapus data siswa di akhir tahun ajaran"
              description="Nama dan jawaban siswa dihapus, rekap nilai anonim tetap disimpan"
              checked={data.privasi.hapusDataAkhirTahun}
              onToggle={() =>
                perbaruiData(
                  (prev) => ({
                    ...prev,
                    privasi: {
                      ...prev.privasi,
                      hapusDataAkhirTahun: !prev.privasi.hapusDataAkhirTahun,
                    },
                  }),
                  'Pengaturan privasi disimpan.',
                )
              }
            />
          </div>

          <div className="privasi-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={() =>
                setToastMessage('Fitur ini aktif setelah backend siap.')
              }
            >
              Ekspor data kelas
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={() => setKonfirmasiHapusAkun(true)}
            >
              Hapus akun
            </button>
          </div>
        </section>
      </div>

      {konfirmasiHapusAkun && (
        <ConfirmDialog
          title="Hapus akun guru ini?"
          description="Penghapusan akun akan menghapus data profil dan sesi yang tersimpan di server."
          itemTitle={profilForm.nama}
          itemMeta={`${profilForm.email} · ${profilForm.sekolah}`}
          confirmLabel="Hapus Akun"
          ariaLabel="Konfirmasi hapus akun"
          onBatal={() => setKonfirmasiHapusAkun(false)}
          onKonfirmasi={() => {
            setKonfirmasiHapusAkun(false);
            setToastMessage('Fitur ini aktif setelah backend siap.');
          }}
        />
      )}

      {toastMessage && (
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      )}
    </div>
  );
}
