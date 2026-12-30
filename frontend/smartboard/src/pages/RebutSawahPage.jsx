import { Link, useParams } from 'react-router-dom';
import Leaderboard from '../components/Leaderboard.jsx';
import OptionTile from '../components/OptionTile.jsx';
import RoomCode from '../components/RoomCode.jsx';
import QrRoom from '../components/QrRoom.jsx';
import LogoGameEdu from '../components/LogoGameEdu.jsx';
import SawahBoard from '../components/SawahBoard.jsx';
import TeamBadge from '../components/TeamBadge.jsx';
import Timer from '../components/Timer.jsx';
import { useArena } from '../hooks/useArena.js';
import { TIM } from '../theme/tokens.js';

function hitungSkorTim(petakSawah) {
  const skor = { A: 0, B: 0, C: 0, D: 0 };
  const jumlah = { A: 0, B: 0, C: 0, D: 0 };
  for (const p of petakSawah) {
    if (p.timPemilik && skor[p.timPemilik] !== undefined) {
      skor[p.timPemilik] += Number(p.poinPanen ?? p.poin_panen ?? p.nilai ?? 0);
      jumlah[p.timPemilik] += 1;
    }
  }
  return Object.entries(TIM)
    .map(([kode, info]) => ({ id: kode, nama: info.nama, tim: kode, poin: skor[kode], jumlahPetak: jumlah[kode] }))
    .sort((a, b) => b.poin - a.poin || b.jumlahPetak - a.jumlahPetak);
}

export default function RebutSawahPage() {
  const { kodeRoom } = useParams();
  const {
    sesi,
    peserta,
    daftarSoal,
    soalAktif,
    petakSawah,
    timGiliran,
    nomorSawah,
    sudahJawab,
    kunciTerbuka,
    sisaDetik,
    fase,
    pilihanHidupkan,
    statusSocket,
    memuat,
    error,
    mulaiGame, ulangGame, pelanggaran, hadir, kabarRoom, emotTerbang, otomatisBerikutnya, setOtomatisBerikutnya, detikBerikutnya, setDetikBerikutnya, sisaBerikutnya,
    bukaJawaban,
    soalBerikutnya,
  } = useArena(kodeRoom);

  if (memuat) {
    return (
      <section className="arena-board">
        <div className="arena-panel">
          <p className="arena-muted">Memuat arena Rebut Sawah…</p>
        </div>
      </section>
    );
  }

  if (error || !sesi) {
    return (
      <section className="arena-board">
        <div className="alert error">{error || 'Sesi tidak ditemukan'}</div>
        <Link className="button ghost" to="/beranda">
          Kembali ke Beranda Arena
        </Link>
      </section>
    );
  }

  const realtimeSiap = statusSocket === 'tersambung';
  const soalTampil = soalAktif || daftarSoal[(nomorSawah || 1) - 1] || daftarSoal[0] || null;
  const papanTim = hitungSkorTim(petakSawah);
  const selesai = fase === 'selesai';
  const juaraTim = papanTim.filter((t) => t.poin === papanTim[0]?.poin && t.jumlahPetak === papanTim[0]?.jumlahPetak);

  return (
    <section className="arena-board">
      <header className="sawah-topbar">
        <div className="sawah-judul">
          <LogoGameEdu /><h1>GameEdu Arena</h1>
          <span className="sawah-subjudul">Rebut Sawah · {sesi.nama}</span>
        </div>
        <div className="sawah-top-kanan">
          <span className="sawah-musim">Musim tanam {Math.min((nomorSawah || soalTampil?.nomor || 1), daftarSoal.length || 12)} / {daftarSoal.length || 12}</span>
          {fase === 'lobi' ? <span className="lobi-kode-atas"><small>Kode room</small><strong>{String(sesi.kodeRoom).replace(/(\d{3})(\d{3})/, '$1 $2')}</strong></span> : <RoomCode kode={sesi.kodeRoom} />}
        </div>
      </header>

      <div className="arena-grid sawah-layout">
        <div className="arena-stage">
          {fase === 'lobi' && (
            <section className="arena-panel sawah-lobi-qr">
              <div className="lobi-isi">
                <span className="lobi-lencana">Lobi pemain · {hadir.length} siswa sudah masuk</span>
                <h1>Rebut petak, panen poinnya</h1>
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
            </section>
          )}
          {fase !== 'lobi' && <SawahBoard petak={petakSawah} timGiliran={timGiliran} />}

          {selesai && (
            <section className="arena-panel sawah-selesai">
              <small>Permainan selesai</small>
              <h2>{juaraTim.length > 1 ? 'Hasil seri' : `Juara Tim ${juaraTim[0]?.nama}`}</h2>
              <p>{juaraTim.map((t) => `Tim ${t.nama}`).join(' dan ')} · {juaraTim[0]?.jumlahPetak} petak · {juaraTim[0]?.poin} poin panen</p>
              <button type="button" className="button primary" disabled={!realtimeSiap} onClick={ulangGame}>Main lagi</button>
              <Link className="button ghost" to="/beranda">Kembali ke Beranda Arena</Link>
            </section>
          )}

          {!selesai && fase !== 'lobi' && soalTampil && (
            <section className="arena-panel">
              <div className="arena-question-head">
                <span className="arena-pill">
                  Soal #{nomorSawah || soalTampil.nomor || 1} ({fase === 'lobi' ? 'Pratinjau tanpa kunci' : 'Aktif'})
                </span>
                <span className="arena-answer-counter">
                  Terjawab: {sudahJawab.sudah} / {sudahJawab.total || peserta.length}
                </span>
              </div>
              {fase === 'soal' && (
                <Timer sisaDetik={sisaDetik} totalDetik={soalTampil.durasiDetik || 30} />
              )}
              <h2 className="arena-question-text">{soalTampil.teks}</h2>
              <div className="arena-options-grid">
                {(soalTampil.opsi || []).map((opsi) => (
                  <OptionTile
                    key={opsi.id || opsi.huruf}
                    huruf={opsi.huruf}
                    teks={opsi.teks}
                    terbuka={fase === 'reveal'}
                    adalahKunci={
                      fase === 'reveal' &&
                      kunciTerbuka &&
                      (kunciTerbuka === opsi.huruf || kunciTerbuka?.huruf === opsi.huruf)
                    }
                  />
                ))}
              </div>
            </section>
          )}

        </div>

        <div className="arena-side-stack">
          {fase !== 'lobi' && (<section className="sawah-giliran" style={{ backgroundColor: TIM[timGiliran || 'A'].bg, color: TIM[timGiliran || 'A'].fg }}>
            <small>{selesai ? 'Permainan selesai' : 'Giliran menanam'}</small>
            <h2>{selesai ? `Juara Tim ${juaraTim[0]?.nama}` : `Tim ${TIM[timGiliran || 'A'].nama}`}</h2>
            <p>{selesai ? 'Panen akhir ada di bawah.' : 'Kapten memilih petak bertanda tunas, yang bersebelahan dengan sawah tim.'}</p>
          </section>
          )}
          {fase !== 'lobi' && (<section className="sawah-petunjuk">
            <p>Ketuk petak bertanda tunas untuk membuka soal. Petak tengah adalah <strong>lumbung padi (500)</strong>: soal tersulit, panen terbesar.</p>
          </section>
          )}
          {fase !== 'lobi' && (<section className="sawah-panen">
            <small>{selesai ? 'Hasil panen akhir' : 'Hasil panen sementara'}</small>
            {papanTim.map((item) => (
              <div key={item.tim} className="sawah-panen-baris">
                <span className="sawah-lingkaran kecil" style={{ backgroundColor: TIM[item.tim].bg, color: TIM[item.tim].fg }}>{item.tim}</span>
                <strong>Tim {item.nama}</strong>
                <span>{item.jumlahPetak} petak</span>
                <b>{item.poin}</b>
              </div>
            ))}
          </section>
          )}
          <Leaderboard daftar={peserta} judul="Peserta Room" />
          {pelanggaran.length > 0 && (
            <article className="arena-pelanggaran">
              <p>Meninggalkan layar</p>
              {pelanggaran.map((item) => <div key={item.siswaId}><strong>{item.nama}</strong><b>{item.jumlah} kali</b></div>)}
            </article>
          )}
          {!selesai && (<section className="arena-panel arena-controls">
            <div>
              <strong>Kontrol Rebut Sawah</strong>
              <p className="arena-muted">
                {pilihanHidupkan
                  ? 'Jawaban tim benar. Kapten memilih di HP: poin petak penuh, atau hidupkan teman dengan poin separuh.'
                  : realtimeSiap
                  ? 'Kapten tim memilih petak bertanda tunas.'
                  : 'Papan 5×5 siap. Pemilihan petak realtime menunggu starter kit server.'}
              </p>
            </div>
            <div className="actions">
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
              {fase === 'lobi' && (
                <button
                  type="button"
                  className="button primary mulai"
                  disabled={!realtimeSiap}
                  onClick={mulaiGame}
                >
                  Mulai Game
                </button>
              )}
              {fase === 'lobi' && <Link className="arena-kembali-beranda" to="/beranda">Kembali ke beranda</Link>}
              {fase !== 'lobi' && (<>
              <button
                type="button"
                className="button ghost"
                disabled={!realtimeSiap || !soalTampil}
                onClick={() => bukaJawaban(soalTampil?.id)}
              >
                Buka Jawaban
              </button>
              <button
                type="button"
                className="button primary"
                disabled={!realtimeSiap || Boolean(pilihanHidupkan)}
                onClick={soalBerikutnya}
              >
                Soal Berikutnya
              </button>
              </>)}
            </div>
          </section>)}
        </div>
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
