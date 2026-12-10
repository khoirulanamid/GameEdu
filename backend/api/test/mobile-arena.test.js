import assert from 'node:assert/strict';
import http from 'node:http';
import test, { mock } from 'node:test';

process.env.JWT_SECRET = 'secret-khusus-test';

const { db } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');
const { buatPetakSawahDefault } = await import('../src/controllers/arena.controller.js');
const { periksaJawabanSoal, susunPeringkatTim } = await import('../src/controllers/mobile.controller.js');
const { buatToken } = await import('../src/utils/token.js');

async function denganServer(fn) {
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  try {
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('periksaJawabanSoal menilai pilihan ganda dan isian di server', () => {
  const soalPg = {
    tipe: 'pilihan_ganda',
    opsi: [
      { id: 10, huruf: 'A', teks: '3', is_kunci: 0 },
      { id: 11, huruf: 'B', teks: '4', is_kunci: 1 },
    ],
  };

  const benarPg = periksaJawabanSoal(soalPg, { opsiId: 11 });
  assert.equal(benarPg.benar, true);
  assert.equal(benarPg.kunci.huruf, 'B');

  const salahPg = periksaJawabanSoal(soalPg, { opsiId: 10 });
  assert.equal(salahPg.benar, false);

  assert.throws(() => periksaJawabanSoal(soalPg, { opsiId: 999 }), { status: 400 });

  const soalIsian = {
    tipe: 'isian',
    opsi: [{ id: 20, huruf: 'A', teks: 'Persegi Panjang', is_kunci: 1 }],
  };
  assert.equal(periksaJawabanSoal(soalIsian, { isian: '  persegi panjang ' }).benar, true);
  assert.equal(periksaJawabanSoal(soalIsian, { isian: 'Segitiga' }).benar, false);
});

test('susunPeringkatTim menjaga keempat tim dan mengurutkan poin tertinggi', () => {
  const hasil = susunPeringkatTim([
    { tim: 'B', totalPoin: 300, poinSesi: 200, poinLatihan: 100 },
    { tim: 'B', totalPoin: 200, poinSesi: 200, poinLatihan: 0 },
    { tim: 'D', totalPoin: 400, poinSesi: 400, poinLatihan: 0 },
  ]);

  assert.equal(hasil.length, 4);
  assert.equal(hasil[0].tim, 'B');
  assert.equal(hasil[0].namaTim, 'Ogan');
  assert.equal(hasil[0].totalPoin, 500);
  assert.equal(hasil[1].tim, 'D');
  assert.equal(hasil[1].namaTim, 'Musi');
});

test('buatPetakSawahDefault menghasilkan papan 5x5 kosong dengan nilai valid', () => {
  const petak = buatPetakSawahDefault();
  assert.equal(petak.length, 25);
  assert.ok(petak.every((p) => p.timPemilik === null));
  assert.ok(petak.every((p) => [100, 200, 300, 500].includes(p.nilai)));
});

test('endpoint mobile: masuk, gabung room, latihan tanpa membocorkan kunci, jawab, hasil, peringkat', async () => {
  const siswaRow = {
    id: 41,
    kelas_id: 2,
    nama: 'Rara Anggraini',
    nis: '20261040',
    tim_default: 'A',
    login_terakhir: null,
    nama_kelas: 'XI IPA 2',
    tahun_ajaran: '2026/2027',
    kode_gabung: 'KLS-7Q2',
    guru_id: 1,
  };

  mock.method(db, 'execute', async (sql) => {
    if (sql.includes('WHERE UPPER(k.kode_gabung)')) return [[siswaRow]];
    if (sql.includes('UPDATE siswa SET login_terakhir')) return [{ affectedRows: 1 }];
    if (sql.includes('WHERE sw.id = :siswaId')) return [[siswaRow]];
    if (sql.includes('WHERE UPPER(s.kode_room)')) {
      return [[{
        id: 7, guru_id: 1, kuis_id: 1, kelas_id: 2, nama: 'Speed Clash Bab 3',
        template: 'speed_clash', mode: 'arena', kode_room: '482913', status: 'berlangsung',
        jadwal: null, mulai_at: null, judul_kuis: 'Bangun Datar', mapel: 'Matematika',
      }]];
    }
    if (sql.includes('FROM peserta_sesi') && sql.includes('sesi_id = :sesiId')) return [[]];
    if (sql.includes('INSERT INTO peserta_sesi')) return [{ insertId: 99 }];
    if (sql.includes('FROM peserta_sesi') && sql.includes('WHERE id = :id')) {
      return [[{ id: 99, sesi_id: 7, siswa_id: 41, tim: 'A', poin: 0, tereliminasi: 0 }]];
    }
    if (sql.includes('FROM kuis') && sql.includes('AND guru_id = :guruId')) {
      return [[{ id: 1, guru_id: 1, judul: 'Bangun Datar', mapel: 'Matematika', bab: 'Bab 3', kelas_sasaran: 'XI', status: 'siap' }]];
    }
    if (sql.includes('FROM soal') && sql.includes('WHERE kuis_id = :kuisId')) {
      return [[{ id: 5, kuis_id: 1, tipe: 'pilihan_ganda', teks: 'Jumlah sisi persegi?', bloom: 'C1', kesulitan: 'mudah', durasi_detik: 30 }]];
    }
    if (sql.includes('FROM opsi o')) {
      return [[
        { id: 17, soal_id: 5, huruf: 'A', teks: '3' },
        { id: 18, soal_id: 5, huruf: 'B', teks: '4' },
      ]];
    }
    if (sql.includes('INSERT INTO latihan')) return [{ insertId: 15 }];
    if (sql.includes('FROM latihan') && sql.includes('WHERE id = :id')) {
      return [[{ id: 15, siswa_id: 41, kuis_id: 1, skor: 0, mulai_at: '2026-12-10T04:00:00Z', selesai_at: null }]];
    }
    if (sql.includes('FROM siswa sw') && sql.includes('ps_agg')) {
      return [[{ id: 41, nama: 'Rara Anggraini', nis: '20261040', tim_default: 'A', poin_sesi: 500, poin_latihan: 90, total_poin: 590 }]];
    }
    if (sql.includes('FROM latihan l') && sql.includes('WHERE l.id = :percobaanId')) {
      return [[{ id: 15, siswa_id: 41, kuis_id: 1, skor: 0, mulai_at: '2026-12-10T04:00:00Z', selesai_at: null, judul_kuis: 'Bangun Datar', mapel: 'Matematika', bab: 'Bab 3' }]];
    }
    if (sql.includes('WHERE id = :soalId AND kuis_id = :kuisId')) {
      return [[{ id: 5, kuis_id: 1, tipe: 'pilihan_ganda', teks: 'Jumlah sisi persegi?', bloom: 'C1', kesulitan: 'mudah', durasi_detik: 30, pembahasan: 'Persegi memiliki 4 sisi.' }]];
    }
    if (sql.includes('FROM opsi') && sql.includes('WHERE soal_id = :soalId')) {
      return [[
        { id: 17, soal_id: 5, huruf: 'A', teks: '3', is_kunci: 0 },
        { id: 18, soal_id: 5, huruf: 'B', teks: '4', is_kunci: 1 },
      ]];
    }
    if (sql.includes('FROM jawaban WHERE latihan_id = :latihanId AND soal_id = :soalId')) return [[]];
    if (sql.includes('INSERT INTO jawaban')) return [{ insertId: 102 }];
    if (sql.includes('COUNT(*) AS total_soal')) return [[{ total_soal: 1 }]];
    if (sql.includes('COUNT(*) AS terjawab')) return [[{ terjawab: 1, jumlah_benar: 1 }]];
    if (sql.includes('UPDATE latihan')) return [{ affectedRows: 1 }];
    if (sql.includes('LEFT JOIN jawaban j')) {
      if (sql.includes('GROUP BY s.bloom')) {
        return [[{ bloom: 'C1', total: 1, benar: 0 }]];
      }
      return [[{
        soal_id: 5, tipe: 'pilihan_ganda', teks: 'Jumlah sisi persegi?', bloom: 'C1',
        pembahasan: 'Persegi memiliki 4 sisi.', jawaban_id: 102, opsi_id: 17, isian: null,
        benar: 0, waktu_ms: 3000, yakin: 'yakin', huruf_dipilih: 'A', teks_dipilih: '3',
        kunci_opsi_id: 18, kunci_huruf: 'B', kunci_teks: '4',
      }]];
    }
    return [[]];
  });

  try {
    await denganServer(async (base) => {
      const masukRes = await fetch(`${base}/api/mobile/masuk`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kodeKelas: 'kls-7q2', nis: '20261040' }),
      });
      assert.equal(masukRes.status, 200);
      const masukJson = await masukRes.json();
      assert.ok(masukJson.data.token);
      assert.equal(masukJson.data.siswa.kelas, 'XI IPA 2');
      const token = masukJson.data.token;

      const gabungRes = await fetch(`${base}/api/mobile/sesi/gabung`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ kodeRoom: '482913' }),
      });
      assert.equal(gabungRes.status, 201);
      const gabungJson = await gabungRes.json();
      assert.equal(gabungJson.data.peserta.tim, 'A');
      assert.equal(gabungJson.data.peserta.poin, 0);

      const mulaiRes = await fetch(`${base}/api/mobile/latihan/1/mulai`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(mulaiRes.status, 201);
      const mulaiJson = await mulaiRes.json();
      assert.equal(mulaiJson.data.soal[0].pembahasan, undefined);
      assert.equal(mulaiJson.data.soal[0].opsi[0].is_kunci, undefined);
      assert.equal(mulaiJson.data.soal[0].opsi[1].is_kunci, undefined);

      const badYakinRes = await fetch(`${base}/api/mobile/latihan/percobaan/15/jawab`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ soalId: 5, opsiId: 18, waktuMs: 1200, yakin: 'ngasal' }),
      });
      assert.equal(badYakinRes.status, 400);

      const jawabRes = await fetch(`${base}/api/mobile/latihan/percobaan/15/jawab`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ soalId: 5, opsiId: 18, waktuMs: 1200, yakin: 'yakin' }),
      });
      assert.equal(jawabRes.status, 201);
      const jawabJson = await jawabRes.json();
      assert.equal(jawabJson.data.benar, true);

      const hasilRes = await fetch(`${base}/api/mobile/latihan/percobaan/15/hasil`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(hasilRes.status, 200);
      const hasilJson = await hasilRes.json();
      assert.equal(hasilJson.data.nomorSalah[0].nomor, 1);
      assert.equal(hasilJson.data.miskonsepsi.length, 1);

      const rankRes = await fetch(`${base}/api/mobile/peringkat?periode=minggu`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(rankRes.status, 200);
      const rankJson = await rankRes.json();
      assert.equal(rankJson.data.peringkatSiswa[0].totalPoin, 590);
      assert.equal(rankJson.data.peringkatTim[0].namaTim, 'Komering');
    });
  } finally {
    mock.restoreAll();
  }
});

test('endpoint arena wajib token smartboard dan tidak membocorkan kunci jawaban', async () => {
  mock.method(db, 'execute', async (sql) => {
    if (sql.includes('WHERE (s.kode_room = :kodeRoom OR s.id = :kodeRoom) AND s.guru_id = :guruId')) {
      return [[{
        id: 7, guru_id: 1, kuis_id: 1, kelas_id: 2, nama: 'Rebut Sawah Bab 3',
        template: 'rebut_sawah', mode: 'arena', kode_room: '482913', status: 'terjadwal',
        jadwal: null, mulai_at: null, selesai_at: null, nama_kuis: 'Bangun Datar',
        mapel: 'Matematika', bab: 'Bab 3', nama_kelas: 'XI IPA 2',
      }]];
    }
    if (sql.includes('FROM peserta_sesi ps')) {
      return [[{ id: 99, siswa_id: 41, tim: 'A', poin: 0, tereliminasi: 0, nama: 'Rara Anggraini', nis: '20261040' }]];
    }
    if (sql.includes('FROM soal') && sql.includes('WHERE kuis_id = :kuisId')) {
      return [[{ id: 5, kuis_id: 1, tipe: 'pilihan_ganda', teks: 'Jumlah sisi persegi?', bloom: 'C1', kesulitan: 'mudah', durasi_detik: 30 }]];
    }
    if (sql.includes('FROM opsi o')) {
      return [[{ id: 17, soal_id: 5, huruf: 'A', teks: '3' }]];
    }
    if (sql.includes('FROM petak_sawah')) return [[]];
    return [[]];
  });

  try {
    const tokenSiswa = buatToken({ sub: 41, peran: 'siswa', kelasId: 2 });
    const tokenSmartboard = buatToken({ sub: 3, peran: 'smartboard', guruId: 1 });

    await denganServer(async (base) => {
      const tolakSiswa = await fetch(`${base}/api/arena/sesi/482913`, {
        headers: { Authorization: `Bearer ${tokenSiswa}` },
      });
      assert.equal(tolakSiswa.status, 403);

      const res = await fetch(`${base}/api/arena/sesi/482913`, {
        headers: { Authorization: `Bearer ${tokenSmartboard}` },
      });
      assert.equal(res.status, 200);
      const json = await res.json();
      assert.equal(json.data.petakSawah.length, 25);
      assert.equal(json.data.soal[0].opsi[0].is_kunci, undefined);
      assert.equal(json.data.soal[0].pembahasan, undefined);
    });
  } finally {
    mock.restoreAll();
  }
});
