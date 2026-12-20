import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ambilDaftarKelas,
  ambilDaftarSmartboard,
  ambilDaftarSiswa,
  ambilGuru,
  ambilProfilGuru,
  gantiPasswordGuru,
  hapusAkunGuru,
  putuskanSmartboard,
  tambahSmartboard,
  ubahAcakOpsiGuru,
  ubahPreferensiGuru,
  ubahKeluarOtomatisGuru,
  ubahFotoProfilGuru,
  ubahProfilGuru,
} from '../../services/api.js';
import '../../styles/kelas-laporan.css';

function ambilInisial(nama) {
  const bagian = String(nama ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (bagian.length === 0) return 'GR';
  if (bagian.length === 1) return bagian[0].slice(0, 2).toUpperCase();
  return `${bagian[0][0]}${bagian[1][0]}`.toUpperCase();
}

function labelPeran(peran) {
  return peran === 'admin' ? 'Admin' : 'Guru';
}

function labelStatus(status) {
  return status === 'nonaktif' ? 'Nonaktif' : 'Aktif';
}

export default function PengaturanPage() {
  const navigate = useNavigate();
  const fotoInputRef = useRef(null);
  const [profil, setProfil] = useState(() => {
    const tersimpan = ambilGuru();
    return {
      nama: tersimpan?.nama ?? '',
      email: tersimpan?.email ?? '',
      mapel: tersimpan?.mapel ?? '',
      sekolah: tersimpan?.sekolah ?? '',
      peran: tersimpan?.peran ?? 'guru',
      status: tersimpan?.status ?? 'aktif',
    };
  });

  const [nama, setNama] = useState(profil.nama);
  const [mapel, setMapel] = useState(profil.mapel);
  const [sekolah, setSekolah] = useState(profil.sekolah);
  const [memuatProfil, setMemuatProfil] = useState(true);
  const [errorMuat, setErrorMuat] = useState('');

  const [menyimpanProfil, setMenyimpanProfil] = useState(false);
  const [pesanProfil, setPesanProfil] = useState('');
  const [errorProfil, setErrorProfil] = useState('');

  const [passwordLama, setPasswordLama] = useState('');
  const [passwordBaru, setPasswordBaru] = useState('');
  const [konfirmasiPassword, setKonfirmasiPassword] = useState('');
  const [menyimpanPassword, setMenyimpanPassword] = useState(false);
  const [pesanPassword, setPesanPassword] = useState('');
  const [errorPassword, setErrorPassword] = useState('');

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
      bulanMulaiTahunAjaran: 7,
      acakOpsiJawaban: true,
      keluarOtomatisMenit: 30,
      pengingatSesi: true,
      ringkasanMingguanEmail: false,
      hapusDataAkhirTahunAjaran: true,
    };
  });
  const [pesanPreferensi, setPesanPreferensi] = useState('');
  const [fotoProfil, setFotoProfil] = useState('');
  const [daftarSmartboard, setDaftarSmartboard] = useState([]);
  const [kodeSmartboard, setKodeSmartboard] = useState(() => new URLSearchParams(window.location.search).get('kodeSmartboard') || '');
  const kodeSmartboardRef = useRef(null);
  const [memuatSmartboard, setMemuatSmartboard] = useState(true);
  const [errorSmartboard, setErrorSmartboard] = useState('');
  const [konfirmasiPutus, setKonfirmasiPutus] = useState(null);
  const [passwordHapusAkun, setPasswordHapusAkun] = useState('');
  const [tampilHapusAkun, setTampilHapusAkun] = useState(false);
  const [errorPrivasi, setErrorPrivasi] = useState('');

  const muatProfil = useCallback(async () => {
    setMemuatProfil(true);
    setErrorMuat('');
    try {
      const data = await ambilProfilGuru();
      setProfil(data);
      setFotoProfil(data.fotoProfil || '');
      setPreferensi((prev) => ({ ...prev, acakOpsiJawaban: data.acakOpsiJawaban ?? true, tampilkanPembahasan: data.tampilkanPembahasan ?? true, efekSuara: data.efekSuara ?? true, keluarOtomatisMenit: data.keluarOtomatisMenit ?? 30 }));
      setNama(data.nama ?? '');
      setMapel(data.mapel ?? '');
      setSekolah(data.sekolah ?? '');
    } catch (err) {
      setErrorMuat(err.message || 'Gagal memuat profil akun.');
    } finally {
      setMemuatProfil(false);
    }
  }, []);

  useEffect(() => {
    muatProfil();
  }, [muatProfil]);

  const muatSmartboard = useCallback(async () => {
    setMemuatSmartboard(true);
    try {
      setDaftarSmartboard(await ambilDaftarSmartboard());
    } catch (err) {
      setErrorSmartboard(err.message || 'Gagal memuat smartboard.');
    } finally {
      setMemuatSmartboard(false);
    }
  }, []);

  useEffect(() => { muatSmartboard(); }, [muatSmartboard]);

  const handleSimpanProfil = async (event) => {
    event.preventDefault();
    setPesanProfil('');
    setErrorProfil('');

    const namaTrim = nama.trim();
    const mapelTrim = mapel.trim();
    const sekolahTrim = sekolah.trim();

    if (!namaTrim) {
      setErrorProfil('Nama lengkap wajib diisi.');
      return;
    }
    if (namaTrim.length > 100) {
      setErrorProfil('Nama lengkap maksimal 100 karakter.');
      return;
    }
    if (mapelTrim.length > 60) {
      setErrorProfil('Mata pelajaran maksimal 60 karakter.');
      return;
    }
    if (sekolahTrim.length > 120) {
      setErrorProfil('Nama sekolah maksimal 120 karakter.');
      return;
    }

    setMenyimpanProfil(true);
    try {
      const terbaru = await ubahProfilGuru({
        nama: namaTrim,
        mapel: mapelTrim,
        sekolah: sekolahTrim,
      });
      setProfil(terbaru);
      setNama(terbaru.nama ?? '');
      setMapel(terbaru.mapel ?? '');
      setSekolah(terbaru.sekolah ?? '');
      setPesanProfil('Profil akun berhasil diperbarui.');
    } catch (err) {
      setErrorProfil(err.message || 'Gagal menyimpan perubahan profil.');
    } finally {
      setMenyimpanProfil(false);
    }
  };

  const resetFieldPassword = () => {
    setPasswordLama('');
    setPasswordBaru('');
    setKonfirmasiPassword('');
  };

  const handleGantiPassword = async (event) => {
    event.preventDefault();
    setPesanPassword('');
    setErrorPassword('');

    if (!passwordLama || !passwordBaru || !konfirmasiPassword) {
      setErrorPassword('Kata sandi lama, kata sandi baru, dan konfirmasi wajib diisi.');
      resetFieldPassword();
      return;
    }
    if (passwordBaru.length < 6) {
      setErrorPassword('Kata sandi baru minimal 6 karakter.');
      resetFieldPassword();
      return;
    }
    if (passwordBaru.length > 100) {
      setErrorPassword('Kata sandi baru maksimal 100 karakter.');
      resetFieldPassword();
      return;
    }
    if (passwordBaru !== konfirmasiPassword) {
      setErrorPassword('Konfirmasi kata sandi baru tidak sama.');
      resetFieldPassword();
      return;
    }
    if (passwordBaru === passwordLama) {
      setErrorPassword('Kata sandi baru tidak boleh sama dengan kata sandi lama.');
      resetFieldPassword();
      return;
    }

    setMenyimpanPassword(true);
    try {
      await gantiPasswordGuru({
        passwordLama,
        passwordBaru,
        konfirmasiPassword,
      });
      setPesanPassword('Kata sandi berhasil diperbarui.');
    } catch (err) {
      setErrorPassword(err.message || 'Gagal mengganti kata sandi.');
    } finally {
      resetFieldPassword();
      setMenyimpanPassword(false);
    }
  };

  const simpanPreferensiLokal = (berikutnya) => {
    setPreferensi(berikutnya);
    localStorage.setItem('dolan-preferensi-lokal', JSON.stringify(berikutnya));
    setPesanPreferensi('Preferensi tampilan lokal disimpan.');
  };

  const handleFotoProfil = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setErrorProfil('File foto harus berupa gambar.'); return; }
    if (file.size > 1024 * 1024) { setErrorProfil('Ukuran foto maksimal 1 MB.'); return; }
    const reader = new FileReader();
    reader.onload = async () => {
      const hasil = String(reader.result || '');
      try {
        const terbaru = await ubahFotoProfilGuru(hasil);
        setProfil(terbaru);
        setFotoProfil(terbaru.fotoProfil || hasil);
        setPesanProfil('Foto profil berhasil disimpan ke akun.');
      } catch (err) {
        setErrorProfil(err.message || 'Gagal menyimpan foto profil.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleTambahSmartboard = async (event) => {
    event.preventDefault();
    setErrorSmartboard('');
    try {
      const baru = await tambahSmartboard(kodeSmartboard.trim().toUpperCase());
      setDaftarSmartboard((prev) => prev.some((item) => item.id === baru.id) ? prev : [...prev, baru]);
      setKodeSmartboard('');
      setPesanPreferensi(`Smartboard ${baru.nama} berhasil dihubungkan.`);
    } catch (err) { setErrorSmartboard(err.message || 'Gagal menambah smartboard.'); }
  };

  const handlePutuskanSmartboard = (item) => setKonfirmasiPutus(item);

  const putuskanTerkonfirmasi = async () => {
    const item = konfirmasiPutus;
    if (!item) return;
    setKonfirmasiPutus(null);
    try {
      await putuskanSmartboard(item.id);
      setDaftarSmartboard((prev) => prev.filter((sb) => sb.id !== item.id));
      setPesanPreferensi(`Smartboard ${item.nama} berhasil diputuskan.`);
    } catch (err) { setErrorSmartboard(err.message || 'Gagal memutuskan smartboard.'); }
  };

  const handleEksporDataKelas = async () => {
    setErrorPrivasi('');
    try {
      const kelas = await ambilDaftarKelas();
      const data = [];
      for (const item of kelas) {
        data.push({ kelas: item, siswa: await ambilDaftarSiswa(item.id) });
      }
      const blob = new Blob([JSON.stringify({ dieksporPada: new Date().toISOString(), data }, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const tautan = document.createElement('a');
      tautan.href = url;
      tautan.download = 'data-kelas-gameedu.json';
      tautan.click();
      URL.revokeObjectURL(url);
      setPesanPreferensi('Data kelas berhasil diekspor.');
    } catch (err) { setErrorPrivasi(err.message || 'Gagal mengekspor data kelas.'); }
  };

  const handleHapusAkun = async (event) => {
    event.preventDefault();
    setErrorPrivasi('');
    try {
      await hapusAkunGuru(passwordHapusAkun);
      localStorage.removeItem('dolan-token-guru');
      localStorage.removeItem('dolan-guru');
      navigate('/login');
    } catch (err) { setErrorPrivasi(err.message || 'Gagal menghapus akun.'); }
  };

  const saklar = (kunci, judul, keterangan, belumAktif = false) => (
    <div className="pengaturan-saklar-row">
      <div><strong>{judul}{belumAktif && <span className="pengaturan-belum-aktif">Belum aktif</span>}</strong><small>{keterangan}</small></div>
      <button type="button" role="switch" aria-checked={Boolean(preferensi[kunci])} className={preferensi[kunci] ? 'pengaturan-saklar aktif' : 'pengaturan-saklar'} onClick={async () => {
        const berikutnya = { ...preferensi, [kunci]: !preferensi[kunci] };
        simpanPreferensiLokal(berikutnya);
        if (['acakOpsiJawaban', 'tampilkanPembahasan', 'efekSuara'].includes(kunci)) {
          try { await ubahPreferensiGuru(kunci, berikutnya[kunci]); }
          catch (err) { setErrorProfil(err.message || 'Gagal menyimpan pengaturan.'); }
        }
      }}>
        <span />
      </button>
    </div>
  );

  return (
    <div>
      <h1 className="pengaturan-page-title">Pengaturan</h1>

      {errorMuat && (
        <div className="form-error" role="alert" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <span>{errorMuat}</span>
          <button
            type="button"
            className="btn-secondary btn-sm-form"
            onClick={muatProfil}
          >
            Coba lagi
          </button>
        </div>
      )}

      {pesanPreferensi && (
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
          <span>{pesanPreferensi}</span>
          <button
            type="button"
            className="btn-secondary btn-sm-form"
            onClick={() => setPesanPreferensi('')}
          >
            Tutup
          </button>
        </div>
      )}

      <div className="pengaturan-stack">
        <section className="card pengaturan-card" aria-labelledby="judul-profil-guru">
          <div className="pengaturan-card-header">
            <h2 id="judul-profil-guru" className="pengaturan-section-title">
              Profil akun
            </h2>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <span className="badge badge-materi">
                Peran: {labelPeran(profil.peran)}
              </span>
              <span className="badge">
                Status: {labelStatus(profil.status)}
              </span>
            </div>
          </div>

          {memuatProfil ? (
            <p className="page-subtitle" style={{ marginBottom: '12px' }}>
              Memuat profil akun...
            </p>
          ) : (
            <>
              <div className="profil-avatar-row">
                <div className="profil-avatar" aria-hidden="true">
                  {fotoProfil ? <img src={fotoProfil} alt="" /> : ambilInisial(profil.nama)}
                </div>
                <input ref={fotoInputRef} type="file" accept="image/*" hidden onChange={handleFotoProfil} />
                <button type="button" className="btn-secondary btn-sm-form" onClick={() => fotoInputRef.current?.click()}>Ganti foto</button>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {profil.nama || 'Pengguna GameEdu'}
                  </div>
                  <div style={{ fontSize: '0.88rem', opacity: 0.75 }}>
                    {profil.email || '-'}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSimpanProfil}>
                <div className="form-grid-2">
                  <div className="form-field">
                    <label className="form-label" htmlFor="profil-nama">
                      Nama lengkap
                    </label>
                    <input
                      id="profil-nama"
                      type="text"
                      className="form-input"
                      maxLength={100}
                      value={nama}
                      onChange={(e) => {
                        setNama(e.target.value);
                        setErrorProfil('');
                        setPesanProfil('');
                      }}
                      disabled={menyimpanProfil}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="profil-email">
                      Email (hanya baca)
                    </label>
                    <input
                      id="profil-email"
                      type="email"
                      className="form-input"
                      value={profil.email}
                      readOnly
                      aria-readonly="true"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="profil-mapel">
                      Mata pelajaran
                    </label>
                    <input
                      id="profil-mapel"
                      type="text"
                      className="form-input"
                      maxLength={60}
                      value={mapel}
                      onChange={(e) => {
                        setMapel(e.target.value);
                        setErrorProfil('');
                        setPesanProfil('');
                      }}
                      disabled={menyimpanProfil}
                      placeholder="Contoh: Matematika"
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="profil-sekolah">
                      Sekolah
                    </label>
                    <input
                      id="profil-sekolah"
                      type="text"
                      className="form-input"
                      maxLength={120}
                      value={sekolah}
                      onChange={(e) => {
                        setSekolah(e.target.value);
                        setErrorProfil('');
                        setPesanProfil('');
                      }}
                      disabled={menyimpanProfil}
                      placeholder="Contoh: SMA Negeri 1 Nusantara"
                    />
                  </div>

                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="profil-peran">
                      Peran akun (hanya baca)
                    </label>
                    <input
                      id="profil-peran"
                      type="text"
                      className="form-input"
                      value={labelPeran(profil.peran)}
                      readOnly
                      aria-readonly="true"
                    />
                  </div>

                  <div className="form-field" style={{ marginBottom: 0 }}>
                    <label className="form-label" htmlFor="profil-status">
                      Status akun (hanya baca)
                    </label>
                    <input
                      id="profil-status"
                      type="text"
                      className="form-input"
                      value={labelStatus(profil.status)}
                      readOnly
                      aria-readonly="true"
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

                {pesanProfil && (
                  <div
                    role="status"
                    style={{
                      marginTop: '14px',
                      padding: '10px 14px',
                      borderRadius: '12px',
                      background: '#dcfce7',
                      color: '#166534',
                      fontWeight: 600,
                      fontSize: '0.88rem',
                    }}
                  >
                    {pesanProfil}
                  </div>
                )}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    marginTop: '16px',
                  }}
                >
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={menyimpanProfil}
                  >
                    {menyimpanProfil ? 'Menyimpan...' : 'Simpan profil'}
                  </button>
                </div>
              </form>
            </>
          )}
        </section>

        <section className="card pengaturan-card pengaturan-smartboard-card">
          <div className="pengaturan-smartboard-header">
            <h2 className="pengaturan-section-title">Smartboard terhubung</h2>
            <button type="button" className="pengaturan-hubungkan-btn" onClick={() => kodeSmartboardRef.current?.focus()}>Hubungkan smartboard</button>
          </div>
          <div className="pengaturan-smartboard-connect">
            <label htmlFor="kode-smartboard">Masukkan kode yang tampil di layar smartboard</label>
            <form onSubmit={handleTambahSmartboard}>
              <input ref={kodeSmartboardRef} id="kode-smartboard" value={kodeSmartboard} onChange={(e) => setKodeSmartboard(e.target.value.toUpperCase())} placeholder="Contoh: K7Q-29D" maxLength={10} required />
              <button type="submit">Hubungkan</button>
            </form>
          </div>
          {errorSmartboard && <p className="form-error" role="alert">{errorSmartboard}</p>}
          {memuatSmartboard ? <p>Memuat smartboard...</p> : daftarSmartboard.length === 0 ? <p>Belum ada smartboard terhubung.</p> : (
            <div className="pengaturan-smartboard-list">
              {daftarSmartboard.map((item) => {
                const terakhir = item.terakhirAktif ? new Date(item.terakhirAktif) : null;
                const aktif = terakhir && Date.now() - terakhir.getTime() < 5 * 60 * 1000;
                return (
                  <div key={item.id} className="pengaturan-smartboard-row">
                    <div className="pengaturan-smartboard-info">
                      <span className="pengaturan-smartboard-icon" aria-hidden="true">▭</span>
                      <div>
                        <strong>{item.nama}</strong>
                        <small>{aktif ? `Aktif sekarang · terhubung ${new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' }).format(terakhir)}` : terakhir ? `Terakhir dipakai ${new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short' }).format(terakhir)}` : `Kode ${item.kodePairing} · belum pernah dipakai`}</small>
                      </div>
                    </div>
                    <button type="button" className="pengaturan-putuskan-btn" onClick={() => handlePutuskanSmartboard(item)}>Putuskan</button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="card pengaturan-card" aria-labelledby="judul-ganti-sandi">
          <div className="pengaturan-card-header">
            <h2 id="judul-ganti-sandi" className="pengaturan-section-title">
              Ganti kata sandi
            </h2>
          </div>

          <form onSubmit={handleGantiPassword}>
            <div className="form-grid-2">
              <div className="form-field">
                <label className="form-label" htmlFor="password-lama">
                  Kata sandi lama
                </label>
                <input
                  id="password-lama"
                  type="password"
                  className="form-input"
                  value={passwordLama}
                  onChange={(e) => {
                    setPasswordLama(e.target.value);
                    setErrorPassword('');
                    setPesanPassword('');
                  }}
                  autoComplete="current-password"
                  disabled={menyimpanPassword}
                  required
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="password-baru">
                  Kata sandi baru
                </label>
                <input
                  id="password-baru"
                  type="password"
                  className="form-input"
                  value={passwordBaru}
                  onChange={(e) => {
                    setPasswordBaru(e.target.value);
                    setErrorPassword('');
                    setPesanPassword('');
                  }}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={100}
                  disabled={menyimpanPassword}
                  required
                />
              </div>

              <div className="form-field" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="password-konfirmasi">
                  Konfirmasi kata sandi baru
                </label>
                <input
                  id="password-konfirmasi"
                  type="password"
                  className="form-input"
                  value={konfirmasiPassword}
                  onChange={(e) => {
                    setKonfirmasiPassword(e.target.value);
                    setErrorPassword('');
                    setPesanPassword('');
                  }}
                  autoComplete="new-password"
                  minLength={6}
                  maxLength={100}
                  disabled={menyimpanPassword}
                  required
                />
              </div>
            </div>

            {errorPassword && (
              <p
                className="form-error"
                role="alert"
                style={{ marginTop: '14px', marginBottom: 0 }}
              >
                {errorPassword}
              </p>
            )}

            {pesanPassword && (
              <div
                role="status"
                style={{
                  marginTop: '14px',
                  padding: '10px 14px',
                  borderRadius: '12px',
                  background: '#dcfce7',
                  color: '#166534',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                }}
              >
                {pesanPassword}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                marginTop: '16px',
              }}
            >
              <button
                type="submit"
                className="btn-primary"
                disabled={menyimpanPassword}
              >
                {menyimpanPassword ? 'Menyimpan...' : 'Simpan kata sandi'}
              </button>
            </div>
          </form>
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
              <label className="form-label" htmlFor="pref-bulan-tahun-ajaran">
                Bulan mulai tahun ajaran
              </label>
              <select
                id="pref-bulan-tahun-ajaran"
                className="form-input"
                value={preferensi.bulanMulaiTahunAjaran ?? 7}
                onChange={(e) =>
                  simpanPreferensiLokal({
                    ...preferensi,
                    bulanMulaiTahunAjaran: Number(e.target.value),
                  })
                }
              >
                {['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'].map((namaBulan, index) => (
                  <option key={namaBulan} value={index + 1}>{namaBulan}</option>
                ))}
              </select>
              <small>Semester ganjil dimulai bulan ini selama 6 bulan, lalu semester genap 6 bulan berikutnya.</small>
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
          <div className="pengaturan-saklar-list">
            {saklar('tampilkanPembahasan', 'Tampilkan pembahasan', 'Pembahasan muncul di HP siswa setelah jawaban dibuka')}
            {saklar('efekSuara', 'Efek suara di smartboard', 'Bunyi saat jawaban dibuka di smartboard')}
            {saklar('acakOpsiJawaban', 'Acak urutan opsi jawaban', 'Mengurangi siswa saling menyontek pilihan huruf')}
          </div>
        </section>

        <section className="card pengaturan-card">
          <div className="pengaturan-card-header"><h2 className="pengaturan-section-title">Keamanan dan notifikasi</h2></div>
          <div className="form-field">
            <label className="form-label" htmlFor="pref-keluar-otomatis">Keluar otomatis di smartboard</label>
            <select id="pref-keluar-otomatis" className="form-input" value={preferensi.keluarOtomatisMenit ?? 30} onChange={async (e) => {
                const menit = Number(e.target.value);
                simpanPreferensiLokal({ ...preferensi, keluarOtomatisMenit: menit });
                try { await ubahKeluarOtomatisGuru(menit); }
                catch (err) { setErrorProfil(err.message || 'Gagal menyimpan pengaturan.'); }
              }}>
              <option value={15}>15 menit tidak aktif</option>
              <option value={30}>30 menit tidak aktif</option>
              <option value={60}>60 menit tidak aktif</option>
              <option value={0}>Tidak keluar otomatis</option>
            </select>
          </div>
          <div className="pengaturan-saklar-list">
            {saklar('pengingatSesi', 'Pengingat sebelum sesi terjadwal', 'Notifikasi 10 menit sebelum sesi dimulai', true)}
            {saklar('ringkasanMingguanEmail', 'Ringkasan mingguan lewat email', 'Rekap capaian kelas setiap Senin pagi', true)}
          </div>
        </section>

        <section className="card pengaturan-card pengaturan-privasi">
          <div className="pengaturan-card-header"><h2 className="pengaturan-section-title">Data dan privasi</h2></div>
          <p>Data siswa adalah data anak di bawah umur. Simpan seperlunya, sesuai UU Pelindungan Data Pribadi.</p>
          <div className="pengaturan-saklar-list">
            {saklar('hapusDataAkhirTahunAjaran', 'Hapus data siswa di akhir tahun ajaran', 'Nama dan jawaban siswa dihapus, rekap kelas anonim tetap disimpan', true)}
          </div>
          {errorPrivasi && <p className="form-error" role="alert">{errorPrivasi}</p>}
          <div className="pengaturan-privasi-actions">
            <button type="button" className="btn-secondary" onClick={handleEksporDataKelas}>Ekspor data kelas</button>
            <button type="button" className="btn-danger" onClick={() => setTampilHapusAkun((prev) => !prev)}>Hapus akun</button>
          </div>
          {tampilHapusAkun && (
            <form onSubmit={handleHapusAkun} className="pengaturan-hapus-akun">
              <p><strong>Peringatan:</strong> akun, kelas, siswa, kuis, soal, dan sesi milik akun ini akan dihapus permanen.</p>
              <label className="form-label" htmlFor="password-hapus-akun">Masukkan kata sandi untuk memastikan</label>
              <input id="password-hapus-akun" type="password" className="form-input" value={passwordHapusAkun} onChange={(e) => setPasswordHapusAkun(e.target.value)} required />
              <button type="submit" className="btn-danger">Ya, hapus akun saya</button>
            </form>
          )}
        </section>
      </div>
      {konfirmasiPutus && (
        <div className="konfirmasi-latar" role="dialog" aria-modal="true" aria-labelledby="konfirmasi-putus-judul" onClick={() => setKonfirmasiPutus(null)}>
          <div className="konfirmasi-kartu" onClick={(event) => event.stopPropagation()}>
            <h2 id="konfirmasi-putus-judul">Putuskan smartboard?</h2>
            <p>{konfirmasiPutus.nama} akan terputus dari akun ini. Kode pairingnya tidak bisa dipakai lagi, layar itu harus dihubungkan ulang kalau mau dipakai lagi.</p>
            <div className="konfirmasi-aksi">
              <button type="button" className="btn-secondary" onClick={() => setKonfirmasiPutus(null)}>Batal</button>
              <button type="button" className="btn-danger" onClick={putuskanTerkonfirmasi}>Ya, putuskan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
