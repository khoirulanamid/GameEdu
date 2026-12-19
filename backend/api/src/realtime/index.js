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

async function ambilPeserta(sesiId) {
  const [baris] = await db.execute(
    `SELECT ps.id, ps.siswa_id, ps.tim, ps.poin, ps.tereliminasi, sw.nama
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
    `SELECT id, baris, kolom, nilai, tim_pemilik AS timPemilik
     FROM petak_sawah WHERE sesi_id = :sesiId ORDER BY baris, kolom`,
    { sesiId },
  );
  return baris;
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
    template: state.sesi.template,
    timGiliran: state.timGiliran || null,
    petakDipilih: state.petakDipilih || null,
    kaptenId: state.kapten?.[state.timGiliran] || null,
  });
  io.to(namaRoom(state.sesi.id)).emit('answer:count', { sudah: 0, total: state.totalPeserta });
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
          io.to(namaRoom(sesi.id)).emit('room:player-joined', {
            nama: socket.data.nama,
            tim: socket.data.tim,
            siswaId: pengguna.sub,
          });
        }
        socket.data.sesiId = sesi.id;
        await socket.join(namaRoom(sesi.id));
        const state = permainan.get(sesi.id);
        if (state?.fase === 'sawah-pilih') {
          socket.emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: state.timGiliran, fase: 'pilih', nomor: state.indeks + 1, totalSoal: state.soal.length, kaptenId: state.kapten?.[state.timGiliran] || null });
        }
        if (state?.fase === 'soal') {
          const soal = state.soal[state.indeks];
          socket.emit('question:show', {
            soalId: soal.id,
            nomor: state.indeks + 1,
            totalSoal: state.soal.length,
            kaptenId: state.kapten?.[state.timGiliran] || null,
            teks: soal.teks,
            tipe: soal.tipe,
            opsi: soal.opsi,
            durasiDetik: Number(soal.durasiDetik || 30),
            template: state.sesi.template,
            timGiliran: state.timGiliran || null,
            petakDipilih: state.petakDipilih || null,
            kaptenId: state.kapten?.[state.timGiliran] || null,
          });
        }
      } catch (error) {
        console.error('room:join gagal', error.message);
      }
    });

    socket.on('game:start', async (payload = {}) => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const sesi = await ambilSesiDariId(payload.sesiId || socket.data.sesiId);
        if (!sesi || Number(pengguna.guruId) !== Number(sesi.guru_id)) return;
        const soal = await daftarSoalTanpaKunci(sesi.kuis_id);
        if (soal.length === 0) return;
        await db.execute("UPDATE sesi SET status = 'berlangsung', mulai_at = NOW(), selesai_at = NULL WHERE id = :id", { id: sesi.id });
        await db.execute('DELETE FROM jawaban WHERE sesi_id = :id', { id: sesi.id });
        await db.execute('UPDATE peserta_sesi SET poin = 0, tereliminasi = 0 WHERE sesi_id = :id', { id: sesi.id });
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
          kapten: Object.fromEntries(['A','B','C','D'].map((tim) => [tim, peserta.filter((x) => x.tim === tim).sort((a,b) => a.siswaId - b.siswaId)[0]?.siswaId || null])),
        };
        permainan.set(sesi.id, state);
        await socket.join(namaRoom(sesi.id));
        socket.data.sesiId = sesi.id;
        io.to(namaRoom(sesi.id)).emit('leaderboard:update', peserta);
        if (sesi.template === 'rebut_sawah') {
          state.fase = 'sawah-pilih';
          io.to(namaRoom(sesi.id)).emit('sawah:update', { petak: await ambilPetak(sesi.id), timGiliran: 'A', fase: 'pilih', kaptenId: state.kapten.A });
        } else {
          kirimSoal(io, state);
        }
      } catch (error) {
        console.error('game:start gagal', error.message);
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
      } catch (error) {
        console.error('answer:submit gagal', error.message);
      }
    });

    socket.on('answer:reveal', async () => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state || state.fase !== 'soal') return;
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
          hasilPerSiswa.set(item.siswaId, {
            benar,
            poin,
            kunci: kunciTampil?.huruf || kunciOpsi?.huruf || null,
            kunciTeks: kunciOpsi?.teks || null,
            pembahasan: pembahasanTampil,
            waktuDetik: jawaban ? Math.max(1, Math.round(jawaban.waktuMs / 1000)) : null,
            terjawab: Boolean(jawaban),
          });
        }

        const papan = await ambilPeserta(state.sesi.id);
        for (const [siswaId, hasil] of hasilPerSiswa) {
          const urutan = papan.findIndex((item) => Number(item.siswaId) === Number(siswaId));
          const lengkap = {
            ...hasil,
            peringkat: urutan >= 0 ? urutan + 1 : null,
            totalPoin: urutan >= 0 ? Number(papan[urutan].poin || 0) : null,
          };
          for (const [, sock] of io.sockets.sockets) {
            if (sock.data.pengguna?.peran === 'siswa' && Number(sock.data.pengguna.sub) === Number(siswaId) && sock.data.sesiId === state.sesi.id) {
              sock.emit('answer:result', lengkap);
            }
          }
        }

        io.to(namaRoom(state.sesi.id)).emit('answer:result', {
          kunci: kunciTampil?.huruf || kunciOpsi?.huruf || null,
          kunciTeks: kunciOpsi?.teks || null,
          pembahasan: pembahasanTampil,
        });
        io.to(namaRoom(state.sesi.id)).emit('leaderboard:update', papan);
        if (state.sesi.template === 'rebut_sawah' && state.petakDipilih) {
          const adaBenar = peserta.some((item) => item.tim === state.timGiliran && hasilPerSiswa.get(item.siswaId)?.benar);
          if (adaBenar) {
            await db.execute(
              'UPDATE petak_sawah SET tim_pemilik = :tim WHERE sesi_id = :sesiId AND baris = :baris AND kolom = :kolom AND tim_pemilik IS NULL',
              { tim: state.timGiliran, sesiId: state.sesi.id, baris: state.petakDipilih.baris, kolom: state.petakDipilih.kolom },
            );
          }
          const urutan = ['A', 'B', 'C', 'D'];
          state.timGiliran = urutan[(urutan.indexOf(state.timGiliran) + 1) % urutan.length];
          state.petakDipilih = null;
          io.to(namaRoom(state.sesi.id)).emit('sawah:update', {
            petak: await ambilPetak(state.sesi.id),
            timGiliran: state.timGiliran,
            fase: 'reveal',
            kaptenId: state.kapten?.[state.timGiliran] || null,
          });
        }
      } catch (error) {
        console.error('answer:reveal gagal', error.message);
      }
    });

    socket.on('question:next', async () => {
      try {
        if (pengguna.peran !== 'smartboard') return;
        const state = permainan.get(socket.data.sesiId);
        if (!state) return;
        state.indeks += 1;
        if (state.indeks >= state.soal.length) {
          state.fase = 'selesai';
          await db.execute("UPDATE sesi SET status = 'selesai', selesai_at = NOW() WHERE id = :id", { id: state.sesi.id });
          const skorAkhir = await ambilPeserta(state.sesi.id);
          io.to(namaRoom(state.sesi.id)).emit('game:end', {
            juara: skorAkhir[0]?.nama || null,
            skorAkhir,
          });
          permainan.delete(state.sesi.id);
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
        if (state.kapten?.[state.timGiliran] && Number(pengguna.sub) !== Number(state.kapten[state.timGiliran])) return;
        const opsiId = Number(payload.opsiId);
        if (!opsiId) return;
        state.suaraTim.set(pengguna.sub, opsiId);
        const hitung = {};
        for (const pilihan of state.suaraTim.values()) hitung[pilihan] = (hitung[pilihan] || 0) + 1;
        io.to(namaRoom(state.sesi.id)).emit('sawah:suara', { hitung, totalSuara: state.suaraTim.size });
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
        state.petakDipilih = { baris, kolom };
        kirimSoal(io, state);
      } catch (error) {
        console.error('sawah:pick gagal', error.message);
      }
    });
  });

  return io;
}
