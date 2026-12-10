import { Link, useParams } from 'react-router-dom';
import Leaderboard from '../../components/arena/Leaderboard.jsx';
import OptionTile from '../../components/arena/OptionTile.jsx';
import RoomCode from '../../components/arena/RoomCode.jsx';
import Timer from '../../components/arena/Timer.jsx';
import { useArena } from '../../hooks/useArena.js';

function labelStatusSocket(status) {
  if (status === 'tersambung') return 'Realtime tersambung';
  if (status === 'menunggu_starter_kit') return 'Menunggu starter kit realtime server';
  if (status === 'menghubungkan') return 'Menghubungkan realtime…';
  return 'Realtime terputus';
}

export default function SpeedClashPage() {
  const { kodeRoom } = useParams();
  const {
    sesi,
    peserta,
    daftarSoal,
    soalAktif,
    sudahJawab,
    kunciTerbuka,
    pembahasanTerbuka,
    sisaDetik,
    fase,
    hasilAkhir,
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
          <p className="arena-muted">Memuat arena Speed Clash…</p>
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

  return (
    <section className="arena-board">
      <header className="arena-topbar">
        <div>
          <Link className="text-link light" to="/arena/beranda">
            ← Beranda Arena
          </Link>
          <p className="eyebrow light">Speed Clash · {sesi.namaKelas}</p>
          <h1>{sesi.nama}</h1>
          <p className="arena-muted">
            {sesi.namaKuis} · {daftarSoal.length} soal
          </p>
        </div>
        <div className="arena-top-widgets">
          <RoomCode kode={sesi.kodeRoom} />
          <span className={`arena-socket-pill ${statusSocket}`}>
            {labelStatusSocket(statusSocket)}
          </span>
        </div>
      </header>

      <div className="arena-grid">
        <div className="arena-stage">
          {fase === 'selesai' ? (
            <section className="arena-panel">
              <p className="eyebrow light">Permainan Selesai</p>
              <h2>{hasilAkhir?.juara ? `Juara: ${hasilAkhir.juara}` : 'Rekap Akhir Sesi'}</h2>
              <p className="arena-muted">
                Terima kasih sudah bermain! Peringkat akhir tertera di papan skor.
              </p>
            </section>
          ) : fase === 'lobi' ? (
            <section className="arena-panel">
              <div className="arena-panel-head">
                <h2>Lobi Pemain</h2>
                <span>{peserta.length} siswa siap</span>
              </div>
              <p className="arena-muted">
                Siswa masuk dari aplikasi mobile menggunakan kode room di atas. Kunci jawaban tidak pernah tampil sebelum dibuka.
              </p>
              {soalTampil && (
                <div className="arena-preview-box">
                  <span className="arena-pill">Pratinjau Soal #1 (tanpa kunci)</span>
                  <p>{soalTampil.teks}</p>
                </div>
              )}
            </section>
          ) : (
            <section className="arena-panel">
              <div className="arena-question-head">
                <span className="arena-pill">Soal #{soalTampil?.nomor || 1}</span>
                <span className="arena-answer-counter">
                  Terjawab: {sudahJawab.sudah} / {sudahJawab.total || peserta.length}
                </span>
              </div>

              <Timer
                sisaDetik={sisaDetik}
                totalDetik={soalTampil?.durasiDetik || 30}
              />

              <h2 className="arena-question-text">{soalTampil?.teks || 'Menunggu soal…'}</h2>

              <div className="arena-options-grid">
                {(soalTampil?.opsi || []).map((opsi) => (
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

              {fase === 'reveal' && pembahasanTerbuka && (
                <div className="arena-reveal-note">
                  <strong>Pembahasan:</strong> {pembahasanTerbuka}
                </div>
              )}
            </section>
          )}

          <section className="arena-panel arena-controls">
            <div>
              <strong>Kontrol Smartboard</strong>
              <p className="arena-muted">
                {realtimeSiap
                  ? 'Kirim perintah sinkron ke seluruh perangkat siswa.'
                  : 'Mode pratinjau REST aktif. Event realtime aktif setelah starter kit server terpasang.'}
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

        <Leaderboard daftar={peserta} />
      </div>
    </section>
  );
}
