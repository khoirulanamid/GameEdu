import { Server } from 'socket.io';
import { db } from '../config/db.js';
import { daftarSoalTanpaKunci } from '../models/mobile.model.js';
import { verifikasiToken } from '../utils/token.js';

const permainan = new Map();

function namaRoom(sesiId) {
  return `sesi-${sesiId}`;
}

async function ambilSesiDariKode(kodeRoom) {
  const [baris] = await db.execute(
    `SELECT s.*, k.judul AS judul_kuis, k.mapel
     FROM sesi s JOIN kuis k ON k.id = s.kuis_id
     WHERE s.kode_room = :kodeRoom LIMIT 1`,
    { kodeRoom: String(kodeRoom || '').trim() },
  );
  return baris[0] || null;
}

async function ambilSesiDariId(sesiId) {
  const [baris] = await db.execute(
    `SELECT s.*, k.judul AS judul_kuis, k.mapel
     FROM sesi s JOIN kuis k ON k.id = s.kuis_id
     WHERE s.id = :sesiId LIMIT 1`,
    { sesiId },
  );
  return baris[0] || null;
}

function terapkanDurasiSesi(sesi, soal) {
  const durasi = Number(sesi?.durasi_soal_detik || 0);
  if (!durasi) return soal;
  return soal.map((item) => ({ ...item, durasiDetik: durasi }));
}

async function ambilPeserta(sesiId) {
  const [baris] = await db.execute(
    `SELECT ps.id, ps.siswa_id, ps.tim, ps.poin, ps.tereliminasi, ps.jumlah_salah, ps.sudah_tebus, sw.nama
     FROM peserta_sesi ps JOIN siswa sw ON sw.id = ps.siswa_id
     WHERE ps.sesi_id = :sesiId
     ORDER BY ps.poin DESC, sw.nama ASC`,
    { sesiId },
  );
  return baris.map((item) => ({
    id: item.id,
    siswaId: item.siswa_id,
    nama: item.nama,
    tim: item.tim,
    poin: Number(item.poin || 0),
    tereliminasi: Boolean(item.tereliminasi),
    jumlahSalah: Number(item.jumlah_salah || 0),
    sudahTebus: Boolean(item.sudah_tebus),
  }));
}

async function siapkanPetak(sesiId) {
  await db.execute('DELETE FROM petak_sawah WHERE sesi_id = :sesiId', { sesiId });
  const polaNilai = [
    [100, 100, 200, 100, 100],
    [100, 300, 300, 300, 100],
    [200, 300, 500, 300, 200],
    [100, 300, 300, 300, 100],
    [100, 100, 200, 100, 100],
  ];
  const sudut = { '0,0': 'A', '0,4': 'B', '4,0': 'C', '4,4': 'D' };
  for (let baris = 0; baris < 5; baris += 1) {
    for (let kolom = 0; kolom < 5; kolom += 1) {
      await db.execute(
        `INSERT IGNORE INTO petak_sawah (sesi_id, baris, kolom, nilai, tim_pemilik)
         VALUES (:sesiId, :baris, :kolom, :nilai, :pemilik)`,
        { sesiId, baris, kolom, nilai: polaNilai[baris][kolom], pemilik: sudut[`${baris},${kolom}`] || null },
      );
    }
  }
}

async function ambilPetak(sesiId) {
  const [baris] = await db.execute(
    `SELECT id, baris, kolom, nilai, tim_pemilik AS timPemilik, poin_panen AS poinPanen
     FROM petak_sawah WHERE sesi_id = :sesiId ORDER BY baris, kolom`,
    { sesiId },
  );
  return baris;
}

async function simpanState(state, segera = false) {
  if (!segera) {
    if (state.timerSimpan) return;
    state.timerSimpan = setTimeout(() => {
      state.timerSimpan = null;
      simpanState(state, true);
    }, 400);
    if (state.timerSimpan.unref) state.timerSimpan.unref();
    return;
  }
  if (state.timerSimpan) { clearTimeout(state.timerSimpan); state.timerSimpan = null; }
  try {
    const data = {
      indeks: state.indeks,
      fase: state.fase,
      jawaban: [...(state.jawaban || new Map()).entries()],
      suaraTim: [...(state.suaraTim || new Map()).entries()],
      jawabanTimAkhir: state.jawabanTimAkhir ?? null,
      totalPeserta: state.totalPeserta,
      timGiliran: state.timGiliran,
      urutanKapten: state.urutanKapten,
      kapten: state.kapten,
      petakDipilih: state.petakDipilih || null,
      pilihanHidupkan: state.pilihanHidupkan || null,
      mulaiSoalAt: state.mulaiSoalAt || null,
      hasilTerakhir: state.hasilTerakhir ? [...state.hasilTerakhir.entries()] : null,
      kunciTerakhir: state.kunciTerakhir || null,
      hasilAkhir: state.hasilAkhir || null,
      riwayatTersimpan: Boolean(state.riwayatTersimpan),
      pelanggaran: state.pelanggaran || {},
    };
    await db.execute(
      'INSERT INTO permainan_state (sesi_id, data) VALUES (:sesiId, :data) ON DUPLICATE KEY UPDATE data = VALUES(data)',
      { sesiId: state.sesi.id, data: JSON.stringify(data) },
    );
  } catch (error) {
    console.error('simpanState gagal', error.message);
  }
}

async function pulihkanState(sesi) {
  try {
    const [rows] = await db.execute('SELECT data FROM permainan_state WHERE sesi_id = :sesiId LIMIT 1', { sesiId: sesi.id });
    if (!rows[0]) return null;
    const data = typeof rows[0].data === 'string' ? JSON.parse(rows[0].data) : rows[0].data;
    const soal = terapkanDurasiSesi(sesi, await daftarSoalTanpaKunci(sesi.kuis_id));
    if (soal.length === 0) return null;
    const state = {
      sesi,
      soal,
      indeks: data.indeks || 0,
      fase: data.fase || 'lobi',
      jawaban: new Map(data.jawaban || []),
      suaraTim: new Map(data.suaraTim || []),
      jawabanTimAkhir: data.jawabanTimAkhir ?? null,
      totalPeserta: data.totalPeserta || 0,
      timGiliran: data.timGiliran || 'A',
      urutanKapten: data.urutanKapten || {},
      kapten: data.kapten || {},
      petakDipilih: data.petakDipilih || null,
      pilihanHidupkan: data.pilihanHidupkan || null,
      mulaiSoalAt: data.mulaiSoalAt || Date.now(),
      hasilTerakhir: data.hasilTerakhir ? new Map(data.hasilTerakhir) : null,
      kunciTerakhir: data.kunciTerakhir || null,
      hasilAkhir: data.hasilAkhir || null,
      riwayatTersimpan: Boolean(data.riwayatTersimpan),
      pelanggaran: data.pelanggaran || {},
    };
    permainan.set(sesi.id, state);
    return state;
  } catch (error) {
    console.error('pulihkanState gagal', error.message);
    return null;
  }
}

const BIAYA_TEBUS = 1000;
function batasSalahState(state) {
  return state.sesi.mode === 'arena' ? Number(state.sesi.batas_salah ?? 3) : 0;
}
function acakUrutanKapten(peserta) {
  return Object.fromEntries(['A','B','C','D'].map((tim) => {
    const anggota = peserta.filter((x) => x.tim === tim).map((x) => x.siswaId);
    for (let i = anggota.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [anggota[i], anggota[j]] = [anggota[j], anggota[i]];
    }
    return [tim, anggota];
  }));
}

function hitungKapten(peserta, urutanKapten, kaptenSekarang = {}) {
  return Object.fromEntries(['A','B','C','D'].map((tim) => {
    const anggota = peserta.filter((x) => x.tim === tim);
    const hidup = new Set(anggota.filter((x) => !x.tereliminasi).map((x) => Number(x.siswaId)));
    const sekarang = Number(kaptenSekarang[tim]);
    if (sekarang && hidup.has(sekarang)) return [tim, sekarang];
    const urutan = urutanKapten?.[tim] || anggota.map((x) => x.siswaId);
    const mulai = urutan.findIndex((id) => Number(id) === sekarang);
    for (let geser = 1; geser <= urutan.length; geser += 1) {
      const calon = Number(urutan[(mulai + geser) % urutan.length]);
      if (hidup.has(calon)) return [tim, calon];
    }
    return [tim, urutan[0] || null];
  }));
}
async function klaimPetak(state, separuh) {
  if (!state.petakDipilih) return;
  await db.execute(
    `UPDATE petak_sawah SET tim_pemilik = :tim, poin_panen = :nilai
     WHERE sesi_id = :sesiId AND baris = :baris AND kolom = :kolom AND tim_pemilik IS NULL`,
    { tim: state.timGiliran, nilai: separuh ? Math.ceil(state.petakDipilih.nilai / 2) : state.petakDipilih.nilai,
      sesiId: state.sesi.id, baris: state.petakDipilih.baris, kolom: state.petakDipilih.kolom },
  );
}
async function selesaiGiliranSawah(io, state) {
  const urutan = ['A', 'B', 'C', 'D'];
  state.timGiliran = urutan[(urutan.indexOf(state.timGiliran) + 1) % urutan.length];
  state.petakDipilih = null;
  state.pilihanHidupkan = null;
  state.kapten = hitungKapten(await ambilPeserta(state.sesi.id), state.urutanKapten, state.kapten);
  io.to(namaRoom(state.sesi.id)).emit('sawah:update', {
    petak: await ambilPetak(state.sesi.id),
    timGiliran: state.timGiliran,
    fase: 'reveal',
    kaptenId: state.kapten?.[state.timGiliran] || null,
    batasSalah: batasSalahState(state),
    biayaTebus: BIAYA_TEBUS,
  });
  await simpanState(state, true);
}
async function simpanRiwayatPermainan(state, skorAkhir) {
  if (state.riwayatTersimpan) return;
  try {
    const [[hitung]] = await db.execute('SELECT COALESCE(MAX(permainan_ke), 0) AS terakhir FROM riwayat_permainan WHERE sesi_id = :sesiId', { sesiId: state.sesi.id });
    const permainanKe = Number(hitung?.terakhir || 0) + 1;
    const [hasil] = await db.execute('INSERT INTO riwayat_permainan (sesi_id, permainan_ke) VALUES (:sesiId, :ke)', { sesiId: state.sesi.id, ke: permainanKe });
    let peringkat = 0;
    let poinSebelumnya = null;
    for (let i = 0; i < skorAkhir.length; i += 1) {
      const item = skorAkhir[i];
      if (poinSebelumnya === null || Number(item.poin || 0) !== poinSebelumnya) peringkat = i + 1;
      poinSebelumnya = Number(item.poin || 0);
      await db.execute(
        'INSERT INTO riwayat_peserta (riwayat_id, siswa_id, nama, tim, poin, peringkat) VALUES (:riwayatId, :siswaId, :nama, :tim, :poin, :peringkat)',
        { riwayatId: hasil.insertId, siswaId: item.siswaId || null, nama: item.nama, tim: item.tim || null, poin: Number(item.poin || 0), peringkat },
      );
    }
    state.riwayatTersimpan = true;
    state.permainanKe = permainanKe;
  } catch (error) {
    console.error('simpanRiwayatPermainan gagal', error.message);
  }
}
function sisaDetikSoal(state) {
  const soal = state.soal[state.indeks];
  const durasi = Number(soal?.durasiDetik || 30);
  if (!state.mulaiSoalAt) return durasi;
  return Math.max(0, Math.ceil(durasi - (Date.now() - state.mulaiSoalAt) / 1000));
}
function kirimSoal(io, state) {
  const soal = state.soal[state.indeks];
  state.fase = 'soal';
  state.jawaban = new Map();
  state.mulaiSoalAt = Date.now();
  state.suaraTim = new Map();
  state.jawabanTimAkhir = null;
  io.to(namaRoom(state.sesi.id)).emit('question:show', {
    soalId: soal.id,
    nomor: state.indeks + 1,
    totalSoal: state.soal.length,
    teks: soal.teks,
    tipe: soal.tipe,
    opsi: soal.opsi,
    durasiDetik: Number(soal.durasiDetik || 30),
    sisaDetik: sisaDetikSoal(state),
    template: state.sesi.template,
    timGiliran: state.timGiliran || null,
    petakDipilih: state.petakDipilih || null,
    kaptenId: state.kapten?.[state.timGiliran] || null,
  });
  io.to(namaRoom(state.sesi.id)).emit('answer:count', { sudah: 0, total: state.totalPeserta });
  if (state.timerBuka) clearTimeout(state.timerBuka);
  const indeksSoalIni = state.indeks;
  state.timerBuka = setTimeout(() => {
    if (state.fase === 'soal' && state.indeks === indeksSoalIni) {
      bukaJawaban(io, state).catch((error) => console.error('buka otomatis gagal', error.message));
    }
  }, Number(soal.durasiDetik || 30) * 1000 + 1000);
  if (state.timerBuka.unref) state.timerBuka.unref();
  simpanState(state);
}

async function bukaJawaban(io, state) {
      try {
        if (!state || state.fase !== 'soal') return;
        if (state.timerBuka) { clearTimeout(state.timerBuka); state.timerBuka = null; }
        state.fase = 'reveal';
        const soal = state.soal[state.indeks];
        const [soalRows] = await db.execute('SELECT s.pembahasan, g.tampilkan_pembahasan FROM soal s JOIN kuis k ON k.id = s.kuis_id JOIN guru g ON g.id = k.guru_id WHERE s.id = :id LIMIT 1', { id: soal.id });
        const pembahasanTampil = soalRows[0]?.tampilkan_pembahasan === 0 ? '' : (soalRows[0]?.pembahasan || '');
        const [opsiRows] = await db.execute('SELECT id, huruf, teks, is_kunci FROM opsi WHERE soal_id = :id ORDER BY huruf, id', { id: soal.id });
        const kunciOpsi = opsiRows.find((item) => Boolean(item.is_kunci));
        const kunciTampil = soal.opsi.find((item) => Number(item.id) === Number(kunciOpsi?.id));
        const peserta = await ambilPeserta(state.sesi.id);
        const durasiMs = Number(soal.durasiDetik || 30) * 1000;
        const hasilPerSiswa = new Map();

        for (const item of peserta) {
          const jawaban = state.jawaban.get(item.siswaId);
          let benar = false;
          if (jawaban?.opsiId && kunciOpsi) benar = Number(jawaban.opsiId) === Number(kunciOpsi.id);
          if (jawaban?.isian && kunciOpsi) benar = jawaban.isian.toLowerCase() === String(kunciOpsi.teks).trim().toLowerCase();
          const poin = benar ? 500 + Math.round(500 * Math.max(0, 1 - jawaban.waktuMs / durasiMs)) : 0;
          if (jawaban) {
            await db.execute(
              `INSERT INTO jawaban (siswa_id, soal_id, opsi_id, sesi_id, latihan_id, isian, benar, waktu_ms, yakin, created_at)
               VALUES (:siswaId, :soalId, :opsiId, :sesiId, NULL, :isian, :benar, :waktuMs, 'cukup', NOW())`,
              {
                siswaId: item.siswaId,
                soalId: soal.id,
                opsiId: jawaban.opsiId,
                sesiId: state.sesi.id,
                isian: jawaban.isian,
                benar: benar ? 1 : 0,
                waktuMs: jawaban.waktuMs,
              },
            );
          }
          if (poin > 0) {
            await db.execute('UPDATE peserta_sesi SET poin = poin + :poin WHERE id = :id', { poin, id: item.id });
          }
          const batas = batasSalahState(state);
          let jumlahSalah = Number(item.jumlahSalah || 0);
          let tereliminasi = Boolean(item.tereliminasi);
          if (batas > 0 && !tereliminasi) {
            let salahHitung = false;
            if (state.sesi.template === 'rebut_sawah') {
              if (item.tim === state.timGiliran) {
                const suara = state.suaraTim.get(item.siswaId);
                if (suara) salahHitung = Number(suara) !== Number(kunciOpsi?.id);
                else if (soal.tipe === 'isian' && Number(item.siswaId) === Number(state.kapten?.[state.timGiliran])) salahHitung = !benar;
              }
            } else {
              salahHitung = !benar;
            }
            if (salahHitung) {
              jumlahSalah += 1;
              tereliminasi = jumlahSalah >= batas;
              await db.execute('UPDATE peserta_sesi SET jumlah_salah = :jumlahSalah, tereliminasi = :tereliminasi WHERE id = :id',
                { jumlahSalah, tereliminasi: tereliminasi ? 1 : 0, id: item.id });
            }
          }
          hasilPerSiswa.set(item.siswaId, {
            benar,
            poin,
            kunci: kunciTampil?.huruf || kunciOpsi?.huruf || null,
            kunciTeks: kunciOpsi?.teks || null,
            pembahasan: pembahasanTampil,
            waktuDetik: jawaban ? Math.max(1, Math.round(jawaban.waktuMs / 1000)) : null,
            terjawab: Boolean(jawaban),
            jumlahSalah,
            batasSalah: batasSalahState(state),
            tereliminasi,
            sudahTebus: Boolean(item.sudahTebus),
            biayaTebus: BIAYA_TEBUS,
          });
        }

        state.hasilTerakhir = hasilPerSiswa;
        state.kunciTerakhir = { kunci: kunciTampil?.huruf || kunciOpsi?.huruf || null, kunciTeks: kunciOpsi?.teks || null, pembahasan: pembahasanTampil };
        const papan = await ambilPeserta(state.sesi.id);
        for (const [siswaId, hasil] of hasilPerSiswa) {
          const urutan = papan.findIndex((item) => Number(item.siswaId) === Number(siswaId));
          const lengkap = {
            ...hasil,
            peringkat: urutan >= 0 ? urutan + 1 : null,
            totalPoin: urutan >= 0 ? Number(papan[urutan].poin || 0) : null,
          };
          hasilPerSiswa.set(siswaId, lengkap);
          for (const [, sock] of io.sockets.sockets) {
            if (sock.data.pengguna?.peran === 'siswa' && Number(sock.data.pengguna.sub) === Number(siswaId) && sock.data.sesiId === state.sesi.id) {
              sock.emit('answer:result', lengkap);
            }
          }
        }

        if (state.sesi.template === 'rebut_sawah' && state.petakDipilih) {
          const adaBenar = peserta.some((item) => item.tim === state.timGiliran && hasilPerSiswa.get(item.siswaId)?.benar);
          state.kapten = hitungKapten(await ambilPeserta(state.sesi.id), state.urutanKapten, state.kapten);
          const papanBaru = await ambilPeserta(state.sesi.id);
          const temanMati = papanBaru.filter((item) => item.tim === state.timGiliran && item.tereliminasi);
          const kaptenHidup = papanBaru.find((item) => Number(item.siswaId) === Number(state.kapten[state.timGiliran]) && !item.tereliminasi);
          if (adaBenar && temanMati.length > 0 && kaptenHidup && batasSalahState(state) > 0) {
            state.pilihanHidupkan = { tim: state.timGiliran, kaptenId: kaptenHidup.siswaId,
              teman: temanMati.map((item) => ({ siswaId: item.siswaId, nama: item.nama })),
              nilaiPetak: state.petakDipilih.nilai };
            io.to(namaRoom(state.sesi.id)).emit('sawah:pilihan-hidupkan', state.pilihanHidupkan);
          } else {
            if (adaBenar) await klaimPetak(state, false);
            await selesaiGiliranSawah(io, state);
          }
        }
        io.to(namaRoom(state.sesi.id)).emit('answer:result', {
          kunci: kunciTampil?.huruf || kunciOpsi?.huruf || null,
          kunciTeks: kunciOpsi?.teks || null,
          pembahasan: pembahasanTampil,
        });
        io.to(namaRoom(state.sesi.id)).emit('leaderboard:update', await ambilPeserta(state.sesi.id));
        await simpanState(state, true);
      } catch (error) {
        console.error('answer:reveal gagal', error.message);
      }
}

export function pasangRealtime(serverHttp) {
  const io = new Server(serverHttp, {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        try {
          const url = new URL(origin);
          if (['localhost', '127.0.0.1'].includes(url.hostname)) return callback(null, true);
        } catch {}
        const diizinkan = (process.env.CORS_ORIGIN || '').split(',').map((item) => item.trim());
        return callback(null, diizinkan.includes(origin));
      },
    },
  });

  io.use((socket, next) => {
    try {
      socket.data.pengguna = verifikasiToken(socket.handshake.auth?.token);
      return next();
    } catch {
      return next(new Error('Token tidak valid'));
    }
  });

  const kehadiran = new Map();
  const EMOT_DIIZINKAN = ['👋', '🔥', '😂', '👍', '🎉', '😱', '💪', '❤️'];
  function daftarHadir(sesiId) {
    return [...(kehadiran.get(sesiId)?.values() || [])].map(({ nama, tim, siswaId }) => ({ nama, tim, siswaId }));
  }

  io.on('connection', (socket) => {
    const pengguna = socket.data.pengguna;

    socket.on('room:join', async (payload = {}) => {
      try {
        const sesi = await ambilSesiDariKode(payload.kodeRoom);
        if (!sesi) return;
        if (pengguna.peran === 'smartboard' && Number(pengguna.guruId) !== Number(sesi.guru_id)) return;
        if (pengguna.peran === 'siswa') {
          const [peserta] = await db.execute(
            'SELECT ps.*, sw.nama FROM peserta_sesi ps JOIN siswa sw ON sw.id = ps.siswa_id WHERE ps.sesi_id = :sesiId AND ps.siswa_id = :siswaId LIMIT 1',
            { sesiId: sesi.id, siswaId: pengguna.sub },
          );
          if (!peserta[0]) return;
          socket.data.nama = payload.namaPanggilan || peserta[0].nama;
          socket.data.tim = peserta[0].tim;
        }
        socket.data.sesiId = sesi.id;
        await socket.join(namaRoom(sesi.id));
        if (pengguna.peran === 'siswa') {
          if (!kehadiran.has(sesi.id)) kehadiran.set(sesi.id, new Map());
          const roomHadir = kehadiran.get(sesi.id);
          const sudahHadir = roomHadir.has(Number(pengguna.sub));
          const entri = roomHadir.get(Number(pengguna.sub)) || { nama: socket.data.nama, tim: socket.data.tim, siswaId: Number(pengguna.sub), sambungan: 0 };
          entri.nama = socket.data.nama;
          entri.sambungan += 1;
          roomHadir.set(Number(pengguna.sub), entri);
          io.to(namaRoom(sesi.id)).emit('room:presence', daftarHadir(sesi.id));
          if (!sudahHadir) {
            socket.to(namaRoom(sesi.id)).emit('room:player-joined', { nama: socket.data.nama, tim: socket.data.tim, siswaId: Number(pengguna.sub) });
          }
        } else {
          socket.emit('room:presence', daftarHadir(sesi.id));
        }
        const state = permainan.get(sesi.id) || await pulihkanState(sesi);
        if (state && pengguna.peran === 'siswa' && Number(payload.pelanggaran || 0) > 0) {
          if (!state.pelanggaran) state.pelanggaran = {};
          const siswaId = Number(pengguna.sub);
          const jumlahBaru = Math.max(state.pelanggaran[siswaId] || 0, Number(payload.pelanggaran));
          if (jumlahBaru !== state.pelanggaran[siswaId]) {
            state.pelanggaran[siswaId] = jumlahBaru;
            io.to(namaRoom(sesi.id)).emit('room:pelanggaran', { nama: socket.data.nama || 'Siswa', siswaId, jumlah: jumlahBaru });
            simpanState(state);
          }
        }
        if (state && pengguna.peran === 'smartboard') {
          const soalIni = state.soal?.[state.indeks];
          const lewatLama = state.mulaiSoalAt && Date.now() - state.mulaiSoalAt > (Number(soalIni?.durasiDetik || 30) + 120) * 1000;
          if (state.fase === 'selesai' || ((state.fase === 'soal' || state.fase === 'reveal') && lewatLama)) {
            if (state.timerBuka) clearTimeout(state.timerBuka);
            state.fase = 'lobi';
            state.indeks = 0;
            state.jawaban = new Map();
            state.hasilTerakhir = null;
            state.kunciTerakhir = null;
            state.hasilAkhir = null;
            state.pelanggaran = {};
            state.riwayatTersimpan = false;
            io.to(namaRoom(sesi.id)).emit('game:lobi', { template: sesi.template });
            await simpanState(state, true);
          }
        }
        if (state?.pelanggaran && pengguna.peran === 'smartboard') {
          const peserta = await ambilPeserta(sesi.id);
          const daftar = Object.entries(state.pelanggaran).map(([siswaId, jumlah]) => ({
            siswaId: Number(siswaId),
            nama: peserta.find((item) => Number(item.siswaId) === Number(siswaId))?.nama || 'Siswa',
            jumlah,
          }));
          if (daftar.length) socket.emit('room:daftar-pelanggaran', daftar);
        }
        if (state?.fase === 'soal' && !state.timerBuka) {
          const indeksSoalIni = state.indeks;
          state.timerBuka = setTimeout(() => {
            if (state.fase === 'soal' && state.indeks === indeksSoalIni) {
              bukaJawaban(io, state).catch((error) => console.error('buka otomatis gagal', error.message));
            }
          }, sisaDetikSoal(state) * 1000 + 1000);
          if (state.timerBuka.unref) state.timerBuka.unref();
        }
        if (state && pengguna.peran === 'siswa') {
          const [cekStatus] = await db.execute('SELECT poin, jumlah_salah, tereliminasi, sudah_tebus FROM peserta_sesi WHERE sesi_id = :sesiId AND siswa_id = :siswaId LIMIT 1', { sesiId: sesi.id, siswaId: pengguna.sub });
          if (cekStatus[0]) {
            socket.emit('arena:status', { tereliminasi: Boolean(cekStatus[0].tereliminasi), jumlahSalah: Number(cekStatus[0].jumlah_salah || 0), sudahTebus: Boolean(cekStatus[0].sudah_tebus), totalPoin: Number(cekStatus[0].poin || 0), batasSalah: batasSalahState(state), biayaTebus: BIAYA_TEBUS });
          }
        }
        if (state?.fase === 'selesai' && state.hasilAkhir) {
          socket.emit('game:end', state.hasilAkhir);
        }
        if (state?.fase === 'sawah-pilih') {
          socket.emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: state.timGiliran, fase: 'pilih', nomor: state.indeks + 1, totalSoal: state.soal.length, kaptenId: state.kapten?.[state.timGiliran] || null });
        }
        if (state && (state.fase === 'soal' || state.fase === 'reveal')) {
          const soal = state.soal[state.indeks];
          socket.emit('question:show', {
            soalId: soal.id,
            nomor: state.indeks + 1,
            totalSoal: state.soal.length,
            teks: soal.teks,
            tipe: soal.tipe,
            opsi: soal.opsi,
            durasiDetik: Number(soal.durasiDetik || 30),
            sisaDetik: state.fase === 'soal' ? sisaDetikSoal(state) : 0,
            template: state.sesi.template,
            timGiliran: state.timGiliran || null,
            petakDipilih: state.petakDipilih || null,
            kaptenId: state.kapten?.[state.timGiliran] || null,
            batasSalah: batasSalahState(state),
            biayaTebus: BIAYA_TEBUS,
            terjawab: state.jawaban.size,
            totalPeserta: state.totalPeserta,
          });
          if (state.sesi.template === 'rebut_sawah') {
            socket.emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: state.timGiliran, fase: state.fase === 'reveal' ? 'reveal' : 'soal', nomor: state.indeks + 1, totalSoal: state.soal.length, kaptenId: state.kapten?.[state.timGiliran] || null });
            const hitung = {};
            for (const pilihan of state.suaraTim.values()) hitung[pilihan] = (hitung[pilihan] || 0) + 1;
            socket.emit('sawah:suara', { hitung, totalSuara: state.suaraTim.size });
            if (state.jawabanTimAkhir) socket.emit('sawah:final', { opsiId: typeof state.jawabanTimAkhir === 'number' ? state.jawabanTimAkhir : null, isian: typeof state.jawabanTimAkhir === 'string' ? state.jawabanTimAkhir : null });
          }
          socket.emit('answer:count', { sudah: state.jawaban.size, total: state.totalPeserta });
          if (state.fase === 'reveal' && state.kunciTerakhir) {
            const pribadi = pengguna.peran === 'siswa' ? state.hasilTerakhir?.get(Number(pengguna.sub)) || state.hasilTerakhir?.get(pengguna.sub) : null;
            socket.emit('answer:result', pribadi ? { ...pribadi, ...state.kunciTerakhir } : state.kunciTerakhir);
            socket.emit('leaderboard:update', await ambilPeserta(sesi.id));
            if (state.pilihanHidupkan) socket.emit('sawah:pilihan-hidupkan', state.pilihanHidupkan);
          }
        }
      } catch (error) {
        console.error('room:join gagal', error.message);
      }
    });

    socket.on('room:emot', (payload = {}) => {
      const sesiId = socket.data.sesiId;
      if (!sesiId || pengguna.peran !== 'siswa') return;
      if (!EMOT_DIIZINKAN.includes(payload.emot)) return;
      const sekarang = Date.now();
      if (sekarang - (socket.data.emotTerakhir || 0) < 700) return;
      socket.data.emotTerakhir = sekarang;
      io.to(namaRoom(sesiId)).emit('room:emot', {
        id: `${socket.id}-${sekarang}`,
        emot: payload.emot,
        nama: socket.data.nama || 'Siswa',
        siswaId: Number(pengguna.sub),
      });
    });

    socket.on('question:countdown', (payload = {}) => {
      const sesiId = socket.data.sesiId;
      if (!sesiId || pengguna.peran !== 'smartboard') return;
      const detik = payload.detik === null ? null : Math.max(0, Math.min(120, Number(payload.detik || 0)));
      io.to(namaRoom(sesiId)).emit('question:countdown', { detik });
    });

    socket.on('room:keluar-layar', () => {
      const sesiId = socket.data.sesiId;
      if (!sesiId || pengguna.peran !== 'siswa') return;
      const state = permainan.get(sesiId);
      if (!state || state.fase !== 'soal') return;
      const sekarang = Date.now();
      if (sekarang - (socket.data.keluarLayarTerakhir || 0) < 3000) return;
      socket.data.keluarLayarTerakhir = sekarang;
      if (!state.pelanggaran) state.pelanggaran = {};
      const siswaId = Number(pengguna.sub);
      state.pelanggaran[siswaId] = (state.pelanggaran[siswaId] || 0) + 1;
      io.to(namaRoom(sesiId)).emit('room:pelanggaran', {
        nama: socket.data.nama || 'Siswa',
        siswaId,
        jumlah: state.pelanggaran[siswaId],
      });
      simpanState(state);
    });

    socket.on('disconnect', () => {
      const sesiId = socket.data.sesiId;
      if (!sesiId || pengguna.peran !== 'siswa') return;
      const roomHadir = kehadiran.get(sesiId);
      const entri = roomHadir?.get(Number(pengguna.sub));
      if (!entri) return;
      entri.sambungan -= 1;
      if (entri.sambungan > 0) return;
      roomHadir.delete(Number(pengguna.sub));
      io.to(namaRoom(sesiId)).emit('room:presence', daftarHadir(sesiId));
      io.to(namaRoom(sesiId)).emit('room:player-left', { nama: entri.nama, tim: entri.tim, siswaId: Number(pengguna.sub) });
    });

    socket.on('game:start', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const sesi = await ambilSesiDariId(payload.sesiId || socket.data.sesiId);
        if (!sesi || Number(pengguna.guruId) !== Number(sesi.guru_id)) return;
        const soal = terapkanDurasiSesi(sesi, await daftarSoalTanpaKunci(sesi.kuis_id));
        if (soal.length === 0) return;
        await db.execute("UPDATE sesi SET status = 'berlangsung', mulai_at = NOW(), selesai_at = NULL WHERE id = :id", { id: sesi.id });
        await db.execute('DELETE FROM jawaban WHERE sesi_id = :id', { id: sesi.id });
        await db.execute('UPDATE peserta_sesi SET poin = 0, tereliminasi = 0, jumlah_salah = 0, sudah_tebus = 0 WHERE sesi_id = :id', { id: sesi.id });
        if (sesi.template === 'rebut_sawah') await siapkanPetak(sesi.id);
        const peserta = await ambilPeserta(sesi.id);
        const state = {
          sesi,
          soal,
          indeks: 0,
          fase: 'lobi',
          jawaban: new Map(),
          totalPeserta: peserta.length,
          timGiliran: 'A',
          urutanKapten: acakUrutanKapten(peserta),
          kapten: {},
          pilihanHidupkan: null,
        };
        state.kapten = hitungKapten(peserta, state.urutanKapten, {});
        permainan.set(sesi.id, state);
        await socket.join(namaRoom(sesi.id));
        socket.data.sesiId = sesi.id;
        io.to(namaRoom(sesi.id)).emit('leaderboard:update', peserta);
        for (const [, sock] of io.sockets.sockets) {
          if (sock.data.pengguna?.peran === 'siswa' && sock.data.sesiId === sesi.id) {
            sock.emit('arena:status', { tereliminasi: false, jumlahSalah: 0, sudahTebus: false, batasSalah: batasSalahState(state), biayaTebus: BIAYA_TEBUS });
          }
        }
        if (sesi.template === 'rebut_sawah') {
          state.fase = 'sawah-pilih';
          io.to(namaRoom(sesi.id)).emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: 'A', fase: 'pilih', kaptenId: state.kapten.A });
          await simpanState(state, true);
        } else {
          kirimSoal(io, state);
        }
      } catch (error) {
        console.error('game:start gagal', error.message);
      }
    });

    socket.on('game:ulang', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const sesi = await ambilSesiDariId(payload.sesiId || socket.data.sesiId);
        if (!sesi || Number(pengguna.guruId) !== Number(sesi.guru_id)) return;
        const soal = terapkanDurasiSesi(sesi, await daftarSoalTanpaKunci(sesi.kuis_id));
        if (soal.length === 0) return;
        await db.execute("UPDATE sesi SET status = 'berlangsung', mulai_at = NULL, selesai_at = NULL WHERE id = :id", { id: sesi.id });
        await db.execute('DELETE FROM jawaban WHERE sesi_id = :id', { id: sesi.id });
        await db.execute('UPDATE peserta_sesi SET poin = 0, tereliminasi = 0, jumlah_salah = 0, sudah_tebus = 0 WHERE sesi_id = :id', { id: sesi.id });
        if (sesi.template === 'rebut_sawah') await siapkanPetak(sesi.id);
        const peserta = await ambilPeserta(sesi.id);
        const lama = permainan.get(sesi.id);
        if (lama?.timerBuka) clearTimeout(lama.timerBuka);
        const state = {
          sesi,
          soal,
          indeks: 0,
          fase: 'lobi',
          jawaban: new Map(),
          suaraTim: new Map(),
          jawabanTimAkhir: null,
          totalPeserta: peserta.length,
          timGiliran: 'A',
          urutanKapten: acakUrutanKapten(peserta),
          kapten: {},
          petakDipilih: null,
          pilihanHidupkan: null,
          hasilTerakhir: null,
          kunciTerakhir: null,
          hasilAkhir: null,
        };
        state.kapten = hitungKapten(peserta, state.urutanKapten, {});
        permainan.set(sesi.id, state);
        await socket.join(namaRoom(sesi.id));
        socket.data.sesiId = sesi.id;
        io.to(namaRoom(sesi.id)).emit('game:lobi', { template: sesi.template });
        io.to(namaRoom(sesi.id)).emit('leaderboard:update', peserta);
        io.to(namaRoom(sesi.id)).emit('room:presence', daftarHadir(sesi.id));
        for (const [, sock] of io.sockets.sockets) {
          if (sock.data.pengguna?.peran === 'siswa' && sock.data.sesiId === sesi.id) {
            sock.emit('arena:status', { tereliminasi: false, jumlahSalah: 0, sudahTebus: false, totalPoin: 0, batasSalah: batasSalahState(state), biayaTebus: BIAYA_TEBUS });
          }
        }
        if (sesi.template === 'rebut_sawah') {
          io.to(namaRoom(sesi.id)).emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: 'A', fase: 'lobi', kaptenId: state.kapten.A });
        }
        await simpanState(state, true);
      } catch (error) {
        console.error('game:ulang gagal', error.message);
      }
    });

    socket.on('answer:submit', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.fase !== 'soal') return;
        const soal = state.soal[state.indeks];
        if (Number(payload.soalId) !== Number(soal.id)) return;
        if (state.jawaban.has(pengguna.sub)) return;
        const [cek] = await db.execute('SELECT tereliminasi FROM peserta_sesi WHERE sesi_id = :sesiId AND siswa_id = :siswaId LIMIT 1', { sesiId: state.sesi.id, siswaId: pengguna.sub });
        if (cek[0]?.tereliminasi) return;
        state.jawaban.set(pengguna.sub, {
          opsiId: payload.opsiId ? Number(payload.opsiId) : null,
          opsi: payload.opsi || null,
          isian: payload.isian ? String(payload.isian).trim() : null,
          waktuMs: Math.max(0, Math.min(Number(payload.waktuMs || Date.now() - state.mulaiSoalAt), Number(soal.durasiDetik || 30) * 1000)),
        });
        io.to(namaRoom(state.sesi.id)).emit('answer:count', {
          sudah: state.jawaban.size,
          total: state.totalPeserta,
        });
        simpanState(state);
      } catch (error) {
        console.error('answer:submit gagal', error.message);
      }
    });

    socket.on('answer:reveal', async () => {
      if (pengguna.peran !== 'smartboard') return;
      await bukaJawaban(io, permainan.get(socket.data.sesiId));
    });

    socket.on('question:next', async () => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state) return;
        if (state.fase === 'soal') {
          await bukaJawaban(io, state);
          return;
        }
        if (state.pilihanHidupkan) {
          io.to(namaRoom(state.sesi.id)).emit('sawah:pilihan-hidupkan', state.pilihanHidupkan);
          return;
        }
        state.indeks += 1;
        if (state.indeks >= state.soal.length) {
          state.fase = 'selesai';
          await db.execute("UPDATE sesi SET status = 'selesai', selesai_at = NOW() WHERE id = :id", { id: state.sesi.id });
          const skorAkhir = await ambilPeserta(state.sesi.id);
          await simpanRiwayatPermainan(state, skorAkhir);
          state.hasilAkhir = { juara: skorAkhir[0]?.nama || null, skorAkhir, permainanKe: state.permainanKe || null };
          io.to(namaRoom(state.sesi.id)).emit('game:end', state.hasilAkhir);
          await simpanState(state, true);
          return;
        }
        if (state.sesi.template === 'rebut_sawah') {
          state.fase = 'sawah-pilih';
          io.to(namaRoom(state.sesi.id)).emit('sawah:update', {
            petak: await ambilPetak(state.sesi.id),
            timGiliran: state.timGiliran,
            fase: 'pilih',
            nomor: state.indeks + 1,
            totalSoal: state.soal.length,
            kaptenId: state.kapten?.[state.timGiliran] || null,
          });
          await simpanState(state, true);
        } else {
          kirimSoal(io, state);
        }
      } catch (error) {
        console.error('question:next gagal', error.message);
      }
    });

    socket.on('sawah:vote', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.sesi.template !== 'rebut_sawah' || state.fase !== 'soal') return;
        if ((socket.data.tim || 'A') !== state.timGiliran || state.jawabanTimAkhir) return;
        const [cekVote] = await db.execute('SELECT tereliminasi FROM peserta_sesi WHERE sesi_id = :sesiId AND siswa_id = :siswaId LIMIT 1', { sesiId: state.sesi.id, siswaId: pengguna.sub });
        if (cekVote[0]?.tereliminasi) return;
        const opsiId = Number(payload.opsiId);
        if (!opsiId) return;
        state.suaraTim.set(pengguna.sub, opsiId);
        const hitung = {};
        for (const pilihan of state.suaraTim.values()) hitung[pilihan] = (hitung[pilihan] || 0) + 1;
        io.to(namaRoom(state.sesi.id)).emit('sawah:suara', { hitung, totalSuara: state.suaraTim.size });
        await simpanState(state, true);
      } catch (error) {
        console.error('sawah:vote gagal', error.message);
      }
    });

    socket.on('sawah:final', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.sesi.template !== 'rebut_sawah' || state.fase !== 'soal') return;
        if ((socket.data.tim || 'A') !== state.timGiliran || state.jawabanTimAkhir) return;
        if (state.kapten?.[state.timGiliran] && Number(pengguna.sub) !== Number(state.kapten[state.timGiliran])) return;
        const opsiId = Number(payload.opsiId) || null;
        const isian = payload.isian ? String(payload.isian).trim() : null;
        if (!opsiId && !isian) return;
        state.jawabanTimAkhir = opsiId || isian;
        const peserta = await ambilPeserta(state.sesi.id);
        for (const item of peserta.filter((x) => x.tim === state.timGiliran)) {
          state.jawaban.set(item.siswaId, {
            opsiId,
            opsi: null,
            isian,
            waktuMs: Math.max(0, Math.min(Date.now() - state.mulaiSoalAt, Number(state.soal[state.indeks].durasiDetik || 30) * 1000)),
          });
        }
        io.to(namaRoom(state.sesi.id)).emit('sawah:final', { opsiId, isian });
        io.to(namaRoom(state.sesi.id)).emit('answer:count', { sudah: state.jawaban.size, total: state.totalPeserta });
        await simpanState(state, true);
      } catch (error) {
        console.error('sawah:final gagal', error.message);
      }
    });

    socket.on('sawah:pick', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.sesi.template !== 'rebut_sawah' || state.fase !== 'sawah-pilih') return;
        if ((socket.data.tim || 'A') !== state.timGiliran) return;
        if (state.kapten?.[state.timGiliran] && Number(pengguna.sub) !== Number(state.kapten[state.timGiliran])) return;
        const baris = Number(payload.baris);
        const kolom = Number(payload.kolom);
        if (baris < 0 || baris > 4 || kolom < 0 || kolom > 4) return;
        const petak = await ambilPetak(state.sesi.id);
        const target = petak.find((item) => item.baris === baris && item.kolom === kolom);
        if (!target || target.timPemilik) return;
        const bersebelahan = petak.some((item) => item.timPemilik === state.timGiliran
          && Math.abs(item.baris - baris) + Math.abs(item.kolom - kolom) === 1);
        if (!bersebelahan) return;
        state.petakDipilih = { baris, kolom, nilai: Number(target.nilai) };
        kirimSoal(io, state);
      } catch (error) {
        console.error('sawah:pick gagal', error.message);
      }
    });
    socket.on('arena:tebus', async () => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.sesi.template === 'rebut_sawah' || batasSalahState(state) === 0) return;
        const [rows] = await db.execute('SELECT * FROM peserta_sesi WHERE sesi_id = :sesiId AND siswa_id = :siswaId LIMIT 1', { sesiId: state.sesi.id, siswaId: pengguna.sub });
        const item = rows[0];
        if (!item || !item.tereliminasi || item.sudah_tebus || Number(item.poin) < BIAYA_TEBUS) return;
        await db.execute('UPDATE peserta_sesi SET poin = poin - :biaya, tereliminasi = 0, jumlah_salah = 0, sudah_tebus = 1 WHERE id = :id', { biaya: BIAYA_TEBUS, id: item.id });
        socket.emit('arena:status', { tereliminasi: false, jumlahSalah: 0, sudahTebus: true, totalPoin: Number(item.poin) - BIAYA_TEBUS, biayaTebus: BIAYA_TEBUS });
        io.to(namaRoom(state.sesi.id)).emit('leaderboard:update', await ambilPeserta(state.sesi.id));
      } catch (error) { console.error('arena:tebus gagal', error.message); }
    });

    socket.on('sawah:pilih-hadiah', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'siswa') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state?.pilihanHidupkan) return;
        if (Number(pengguna.sub) !== Number(state.pilihanHidupkan.kaptenId)) return;
        const hidupkanId = Number(payload.hidupkanSiswaId) || null;
        const teman = state.pilihanHidupkan.teman.find((item) => Number(item.siswaId) === hidupkanId);
        if (hidupkanId && !teman) return;
        if (teman) {
          await db.execute('UPDATE peserta_sesi SET tereliminasi = 0, jumlah_salah = 0 WHERE sesi_id = :sesiId AND siswa_id = :siswaId', { sesiId: state.sesi.id, siswaId: hidupkanId });
          await klaimPetak(state, true);
        } else {
          await klaimPetak(state, false);
        }
        if (teman) {
          for (const [, sock] of io.sockets.sockets) {
            if (sock.data.pengguna?.peran === 'siswa' && Number(sock.data.pengguna.sub) === hidupkanId && sock.data.sesiId === state.sesi.id) {
              sock.emit('arena:status', { tereliminasi: false, jumlahSalah: 0, batasSalah: batasSalahState(state), biayaTebus: BIAYA_TEBUS, dihidupkan: true });
            }
          }
        }
        io.to(namaRoom(state.sesi.id)).emit('sawah:hadiah-dipilih', { hidupkanSiswaId: hidupkanId, nama: teman?.nama || null, separuh: Boolean(teman) });
        io.to(namaRoom(state.sesi.id)).emit('leaderboard:update', await ambilPeserta(state.sesi.id));
        await selesaiGiliranSawah(io, state);
      } catch (error) { console.error('sawah:pilih-hadiah gagal', error.message); }
    });
  });

  return io;
}
