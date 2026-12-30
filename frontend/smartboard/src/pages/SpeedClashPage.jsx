import { Link, useParams } from 'react-router-dom';
import { useArena } from '../hooks/useArena.js';
import QrRoom from '../components/QrRoom.jsx';
import LogoGameEdu from '../components/LogoGameEdu.jsx';
import '../styles/arena-speed.css';

const warnaOpsi = ['#a5b4fc', '#fdba74', '#5eead4', '#f9a8d4'];

export default function SpeedClashPage() {
  const { kodeRoom } = useParams();
  const {
    sesi, peserta, daftarSoal, soalAktif, sudahJawab, kunciTerbuka,
    pembahasanTerbuka, sisaDetik, fase, hasilAkhir, statusSocket,
    memuat, error, hadir, pelanggaran, kabarRoom, emotTerbang, mulaiGame, ulangGame, bukaJawaban, soalBerikutnya, otomatisBerikutnya, setOtomatisBerikutnya, detikBerikutnya, setDetikBerikutnya, sisaBerikutnya,
  } = useArena(kodeRoom);

  if (memuat) return <section className="arena-speed"><div className="arena-speed-empty">Memuat arena Speed Clash…</div></section>;
  if (error || !sesi) return (
    <section className="arena-speed">
      <div className="arena-speed-error">{error || 'Sesi tidak ditemukan'}</div>
      <Link className="arena-speed-back" to="/beranda">Kembali ke Beranda Arena</Link>
    </section>
  );

  const realtimeSiap = statusSocket === 'tersambung';
  const soalTampil = soalAktif || daftarSoal[0] || null;
  const totalDetik = soalTampil?.durasiDetik || 30;
  const persenWaktu = fase === 'lobi' ? 100 : Math.max(0, Math.min(100, (sisaDetik / totalDetik) * 100));
  const totalSiswa = sudahJawab.total || peserta.length;
  const peringkatSemua = [...(hasilAkhir?.skorAkhir?.length ? hasilAkhir.skorAkhir : peserta)].sort((a, b) => (b.poin || 0) - (a.poin || 0));
  const peringkat = fase === 'selesai' ? peringkatSemua : peringkatSemua.slice(0, 5);

  return (
    <section className="arena-speed">
      <header className="arena-speed-topbar">
        <div>
          <LogoGameEdu /><strong>GameEdu Arena</strong>
          <span>Speed Clash · {sesi.mapel || 'Mata pelajaran'}{sesi.bab ? ` · ${sesi.bab}` : ''}</span>
        </div>
        <div className="arena-speed-room">
          <span>Soal {soalTampil?.nomor || 1} / {daftarSoal.length}</span>
          <div><small>Kode room</small><strong>{String(sesi.kodeRoom).replace(/(\d{3})(\d{3})/, '$1 $2')}</strong></div>
          {fase !== 'lobi' && <QrRoom kode={sesi.kodeRoom} />}
        </div>
      </header>

      <div className={`arena-speed-grid${fase === 'selesai' ? ' selesai' : ''}`}>
        <main>
          <article className="arena-speed-question">
            {fase === 'selesai' ? (
              <>
                <p>Permainan selesai</p>
                <h1>{(hasilAkhir?.juara || peringkatSemua[0]?.nama) ? `Juara: ${hasilAkhir?.juara || peringkatSemua[0].nama}` : 'Rekap akhir sesi'}</h1>
                <div className="arena-speed-akhir">
                  <h2>Peringkat akhir kuis ini</h2>
                  <div className="akhir-podium">
                    {[peringkatSemua[1], peringkatSemua[0], peringkatSemua[2]].filter(Boolean).map((item) => {
                      const peringkatItem = peringkatSemua.indexOf(item) + 1;
                      const inisial = item.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase();
                      return (
                        <div key={item.id || item.siswaId} className={`akhir-podium-item juara-${peringkatItem}`}>
                          <div className={`akhir-avatar warna-${peringkatItem}`}>{inisial}</div>
                          <strong>{item.nama.split(' ')[0]}</strong>
                          <small>{item.poin || 0} poin</small>
                          <div className="akhir-blok">{peringkatItem}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="akhir-daftar">
                    {peringkatSemua.slice(3).map((item, index) => (
                      <article key={item.id || item.siswaId}>
                        <span className="akhir-nomor">{index + 4}</span>
                        <span className="akhir-inisial">{item.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase()}</span>
                        <strong>{item.nama}</strong>
                        <b>{item.poin || 0}</b>
                      </article>
                    ))}
                  </div>
                </div>
                <div className="akhir-aksi">
                  <button type="button" className="utama" disabled={!realtimeSiap} onClick={ulangGame}>Main lagi</button>
                  <Link to="/beranda">Kembali ke beranda</Link>
                </div>
              </>
            ) : fase === 'lobi' ? (
              <div className="lobi-isi">
                <span className="lobi-lencana">Lobi pemain · {hadir.length} siswa sudah masuk</span>
                <h1>Siapa cepat, dia dapat poin</h1>
                <QrRoom kode={sesi.kodeRoom} ukuran={260} besar />
                <div className="lobi-kode kecil">
                  <small>atau ketik kode room</small>
                  <strong>{String(sesi.kodeRoom).replace(/(\d{3})(\d{3})/, '$1 $2')}</strong>
                </div>
                <div className="lobi-langkah">
                  <span><b>1</b> Pindai QR besar ini</span>
                  <span><b>2</b> Atau ketik kode room di HP</span>
                  <span><b>3</b> Tunggu guru klik Mulai game</span>
                </div>
                <div className="lobi-peserta">
                  {hadir.length === 0 ? <span className="lobi-sepi">Belum ada siswa masuk. Nama siswa yang masuk langsung muncul di sini.</span> : hadir.map((item, index) => (
                    <div key={item.siswaId} className="lobi-orang" style={{ animationDelay: `${(index % 6) * 0.35}s` }}>
                      <span className={`lobi-avatar warna-${index % 4}`}>{item.nama.split(' ').slice(0, 2).map((kata) => kata[0]).join('').toUpperCase()}</span>
                      <small>{item.nama.split(' ')[0]}</small>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <h1>{soalTampil?.teks || 'Menunggu soal…'}</h1>
            )}
          </article>

          {fase !== 'selesai' && fase !== 'lobi' && (
          <div className="arena-speed-options">
            {(soalTampil?.opsi || []).map((opsi, index) => {
              const adalahKunci = fase === 'reveal' && kunciTerbuka && (kunciTerbuka === opsi.huruf || kunciTerbuka?.huruf === opsi.huruf);
              return (
                <div key={opsi.id || opsi.huruf} className={adalahKunci ? 'arena-speed-option kunci' : 'arena-speed-option'} style={{ background: warnaOpsi[index % warnaOpsi.length] }}>
                  <span>{opsi.huruf}</span><strong>{opsi.teks}</strong>
                </div>
              );
            })}
          </div>

          )}
          {fase === 'reveal' && pembahasanTerbuka && (
            <div className="arena-speed-pembahasan"><strong>Pembahasan:</strong> {pembahasanTerbuka}</div>
          )}
          {!realtimeSiap && <p className="arena-speed-note">Siswa menjawab dari HP masing-masing.</p>}
        </main>

        {fase !== 'selesai' && (
        <aside className="arena-speed-side">
          {pelanggaran.length > 0 && (
          <article className="arena-pelanggaran">
            <p>Meninggalkan layar</p>
            {pelanggaran.map((item) => <div key={item.siswaId}><strong>{item.nama}</strong><b>{item.jumlah} kali</b></div>)}
          </article>
          )}
          {fase !== 'selesai' && fase !== 'lobi' && (
          <article className="arena-speed-timer">
            <p>Sisa waktu</p>
            <strong>{fase === 'lobi' ? totalDetik : sisaDetik}</strong>
            <span>detik</span>
            <div className="arena-speed-progress"><i style={{ width: `${persenWaktu}%` }} /></div>
            <small><b>{sudahJawab.sudah} dari {totalSiswa} siswa</b> sudah menjawab</small>
          </article>

          )}
          <article className="arena-speed-leaderboard">
            <p>Papan peringkat</p>
            {peringkat.length === 0 ? <span>Belum ada peserta.</span> : peringkat.map((item, index) => (
              <div key={item.id || item.siswaId || index}>
                <span>{index + 1}</span><strong>{item.nama}{item.tereliminasi ? ' · Tereliminasi' : ''}</strong><b>{item.poin || 0}</b>
              </div>
            ))}
          </article>

          {fase !== 'selesai' && (
          <div className="arena-speed-controls">
            <div className="otomatis-berikutnya">
                <label className="saklar-baris">
                  <span className="saklar">
                    <input type="checkbox" checked={otomatisBerikutnya} onChange={(e) => setOtomatisBerikutnya(e.target.checked)} />
                    <i />
                  </span>
                  Soal berikutnya otomatis
                </label>
                <label>
                  sesudah
                  <input type="number" min="1" max="120" value={detikBerikutnya} onChange={(e) => setDetikBerikutnya(Math.max(1, Math.min(120, Number(e.target.value) || 1)))} />
                  detik
                </label>
                {sisaBerikutnya !== null && <strong>Soal berikutnya dalam {sisaBerikutnya} detik</strong>}
              </div>
            {fase === 'lobi' ? (
              <>
                <button type="button" className="utama" disabled={!realtimeSiap} onClick={mulaiGame}>Mulai game</button>
                <Link className="arena-kembali-beranda" to="/beranda">Kembali ke beranda</Link>
              </>
            ) : (
              <>
                <button type="button" disabled={!realtimeSiap || !soalTampil} onClick={() => bukaJawaban(soalTampil?.id)}>Buka jawaban</button>
                <button type="button" className="utama" disabled={!realtimeSiap} onClick={soalBerikutnya}>Soal berikutnya</button>
              </>
            )}
          </div>
          )}
        </aside>
        )}
      </div>
      <div className="room-kabar" aria-live="polite">
        {kabarRoom.map((item) => <div key={item.id}>{item.teks}</div>)}
      </div>
      <div className="room-terbang" aria-hidden="true">
        {emotTerbang.map((item) => (
          <span key={item.id} style={{ left: `${item.kiri}%` }}>{item.emot}<small>{item.nama.split(' ')[0]}</small></span>
        ))}
      </div>
    </section>
  );
}
