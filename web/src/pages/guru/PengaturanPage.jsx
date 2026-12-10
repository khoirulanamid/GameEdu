import { useState } from 'react';
import '../../styles/kelas-laporan.css';

function bacaProfilGuruDasar() {
  try {
    const tersimpan = JSON.parse(localStorage.getItem('dolan-guru') ?? 'null');
    if (tersimpan && typeof tersimpan === 'object') {
      return {
        nama: tersimpan.nama ?? 'Rahmawati Zahra',
        email: tersimpan.email ?? 'guru@sekolah.sch.id',
        mapel: tersimpan.mapel ?? 'Matematika',
        sekolah: tersimpan.sekolah ?? 'SMA Negeri 1 Nusantara',
      };
    }
  } catch {
    // abaikan jika JSON tidak valid
  }
  return {
    nama: 'Rahmawati Zahra',
    email: 'guru@sekolah.sch.id',
    mapel: 'Matematika',
    sekolah: 'SMA Negeri 1 Nusantara',
  };
}

function ambilInisial(nama) {
  const bagian = String(nama ?? '').trim().split(/\s+/).filter(Boolean);
  if (bagian.length === 0) return 'GR';
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

export default function PengaturanPage() {
  const [profil] = useState(() => bacaProfilGuruDasar());
  const [preferensi, setPreferensi] = useState(() => {
    try {
      const saved = JSON.parse(
        localStorage.getItem('dolan-preferensi-lokal') ?? 'null',
      );
      if (saved) return saved;
    } catch {
      // pakai default
    }
    return {
      durasiDefaultDetik: 30,
      modeDefault: 'latihan',
      tampilkanPembahasan: true,
      efekSuara: true,
    };
  });
  const [pesan, setPesan] = useState('');

  const simpanPreferensiLokal = (berikutnya) => {
    setPreferensi(berikutnya);
    localStorage.setItem('dolan-preferensi-lokal', JSON.stringify(berikutnya));
    setPesan('Preferensi tampilan lokal disimpan.');
  };

  return (
    <div>
      <h1 className="pengaturan-page-title">Pengaturan</h1>

      {pesan && (
        <div
          className="card"
          role="status"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{pesan}</span>
          <button
            type="button"
            className="btn-secondary btn-sm-form"
            onClick={() => setPesan('')}
          >
            Tutup
          </button>
        </div>
      )}

      <div className="pengaturan-stack">
        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Profil guru</h2>
          </div>

          <div className="profil-avatar-row">
            <div className="profil-avatar" aria-hidden="true">
              {ambilInisial(profil.nama)}
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>{profil.nama}</div>
              <div style={{ fontSize: '0.88rem', opacity: 0.75 }}>
                {profil.email}
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="profil-nama">
                Nama lengkap
              </label>
              <input
                id="profil-nama"
                className="form-input"
                value={profil.nama}
                readOnly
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
                value={profil.email}
                readOnly
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="profil-mapel">
                Mapel utama
              </label>
              <input
                id="profil-mapel"
                className="form-input"
                value={profil.mapel}
                readOnly
              />
            </div>

            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="profil-sekolah">
                Sekolah
              </label>
              <input
                id="profil-sekolah"
                className="form-input"
                value={profil.sekolah}
                readOnly
              />
            </div>
          </div>
        </section>

        <section className="card pengaturan-card">
          <div className="pengaturan-card-header">
            <h2 className="pengaturan-section-title">Preferensi game (lokal)</h2>
          </div>

          <div className="form-grid-2">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label className="form-label" htmlFor="pref-durasi">
                Durasi default per soal
              </label>
              <select
                id="pref-durasi"
                className="form-input"
                value={preferensi.durasiDefaultDetik}
                onChange={(e) =>
                  simpanPreferensiLokal({
                    ...preferensi,
                    durasiDefaultDetik: Number(e.target.value),
                  })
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
                value={preferensi.modeDefault}
                onChange={(e) =>
                  simpanPreferensiLokal({
                    ...preferensi,
                    modeDefault: e.target.value,
                  })
                }
              >
                <option value="latihan">
                  Latihan (semua main sampai akhir)
                </option>
                <option value="arena">Arena (eliminasi + revival)</option>
              </select>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
