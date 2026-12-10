import { Link, useParams } from 'react-router-dom';
import Leaderboard from '../../components/arena/Leaderboard.jsx';
import OptionTile from '../../components/arena/OptionTile.jsx';
import RoomCode from '../../components/arena/RoomCode.jsx';
import SawahBoard from '../../components/arena/SawahBoard.jsx';
import TeamBadge from '../../components/arena/TeamBadge.jsx';
import Timer from '../../components/arena/Timer.jsx';
import { useArena } from '../../hooks/useArena.js';
import { TIM } from '../../theme/tokens.js';

function hitungSkorTim(petakSawah, peserta) {
  const skor = { A: 0, B: 0, C: 0, D: 0 };
  for (const p of petakSawah) {
    if (p.timPemilik && skor[p.timPemilik] !== undefined) {
      skor[p.timPemilik] += Number(p.nilai || 0);
    }
  }
  for (const siswa of peserta) {
    if (siswa.tim && skor[siswa.tim] !== undefined) {
      skor[siswa.tim] += Number(siswa.poin || 0);
    }
  }
  return Object.entries(TIM)
    .map(([kode, info]) => ({
      id: kode,
      nama: info.nama,
      tim: kode,
      poin: skor[kode],
    }))
    .sort((a, b) => b.poin - a.poin);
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
        <Link className="button ghost" to="/arena/beranda">
          Kembali ke Beranda Arena
        </Link>
      </section>
    );
  }

  const realtimeSiap = statusSocket === 'tersambung';
  const soalTampil = soalAktif || daftarSoal[0] || null;
  const papanTim = hitungSkorTim(petakSawah, peserta);

  return (
    <section className="arena-board">
      <header className="arena-topbar">
        <div>
          <Link className="text-link light" to="/arena/beranda">
            ← Beranda Arena
          </Link>
          <p className="eyebrow light">Rebut Sawah · {sesi.namaKelas}</p>
          <h1>{sesi.nama}</h1>
          <div className="arena-turn-info">
            <span>Giliran tim aktif:</span>
            <TeamBadge tim={timGiliran} />
          </div>
        </div>
        <div className="arena-top-widgets">
          <RoomCode kode={sesi.kodeRoom} />
          <span className={`arena-socket-pill ${statusSocket}`}>
            {realtimeSiap ? 'Realtime tersambung' : 'Menunggu starter kit realtime server'}
          </span>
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
                  ? 'Kapten tim memilih petak lewat event sawah:pick dari aplikasi mobile.'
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
          <Leaderboard daftar={papanTim} judul="Skor Tim" />
          <Leaderboard daftar={peserta} judul="Peserta Room" />
        </div>
      </div>
    </section>
  );
}
