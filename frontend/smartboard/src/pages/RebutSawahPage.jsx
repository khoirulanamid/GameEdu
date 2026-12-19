import { Link, useParams } from 'react-router-dom';
import Leaderboard from '../components/Leaderboard.jsx';
import OptionTile from '../components/OptionTile.jsx';
import RoomCode from '../components/RoomCode.jsx';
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
      skor[p.timPemilik] += Number(p.nilai || 0);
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
    sudahJawab,
    kunciTerbuka,
    sisaDetik,
    fase,
    statusSocket,
    memuat,
    error,
    mulaiGame,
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
  const soalTampil = soalAktif || daftarSoal[0] || null;
  const papanTim = hitungSkorTim(petakSawah);

  return (
    <section className="arena-board">
      <header className="sawah-topbar">
        <div className="sawah-judul">
          <h1>Rebut Sawah</h1>
          <span className="sawah-badge">Territory Grid</span>
          <span className="sawah-subjudul">{sesi.nama} · mode Arena</span>
        </div>
        <div className="sawah-top-kanan">
          <span className="sawah-musim">Musim tanam {Math.min((soalTampil?.nomor || 1), daftarSoal.length || 12)} / {daftarSoal.length || 12}</span>
          <RoomCode kode={sesi.kodeRoom} />
        </div>
      </header>

      <div className="arena-grid sawah-layout">
        <div className="arena-stage">
          <SawahBoard petak={petakSawah} timGiliran={timGiliran} />

          {soalTampil && (
            <section className="arena-panel">
              <div className="arena-question-head">
                <span className="arena-pill">
                  Soal #{soalTampil.nomor || 1} ({fase === 'lobi' ? 'Pratinjau tanpa kunci' : 'Aktif'})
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

          <section className="arena-panel arena-controls">
            <div>
              <strong>Kontrol Rebut Sawah</strong>
              <p className="arena-muted">
                {realtimeSiap
                  ? 'Kapten tim memilih petak bertanda tunas.'
                  : 'Papan 5×5 siap. Pemilihan petak realtime menunggu starter kit server.'}
              </p>
            </div>
            <div className="actions">
              <button
                type="button"
                className="button primary"
                disabled={!realtimeSiap}
                onClick={mulaiGame}
              >
                Mulai Game
              </button>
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
                className="button ghost"
                disabled={!realtimeSiap}
                onClick={soalBerikutnya}
              >
                Soal Berikutnya
              </button>
            </div>
          </section>
        </div>

        <div className="arena-side-stack">
          <section className="sawah-giliran" style={{ backgroundColor: TIM[timGiliran || 'A'].bg, color: TIM[timGiliran || 'A'].fg }}>
            <small>Giliran menanam</small>
            <h2>Tim {TIM[timGiliran || 'A'].nama}</h2>
            <p>Kapten memilih petak bertanda tunas, yang bersebelahan dengan sawah tim.</p>
          </section>
          <section className="sawah-petunjuk">
            <p>Ketuk petak bertanda tunas untuk membuka soal. Petak tengah adalah <strong>lumbung padi (500)</strong>: soal tersulit, panen terbesar.</p>
          </section>
          <section className="sawah-panen">
            <small>Hasil panen sementara</small>
            {papanTim.map((item) => (
              <div key={item.tim} className="sawah-panen-baris">
                <span className="sawah-lingkaran kecil" style={{ backgroundColor: TIM[item.tim].bg, color: TIM[item.tim].fg }}>{item.tim}</span>
                <strong>Tim {item.nama}</strong>
                <span>{item.jumlahPetak} petak</span>
                <b>{item.poin}</b>
              </div>
            ))}
          </section>
          <Leaderboard daftar={peserta} judul="Peserta Room" />
        </div>
      </div>
    </section>
  );
}
