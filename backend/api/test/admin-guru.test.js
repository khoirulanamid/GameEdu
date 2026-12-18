import assert from 'node:assert/strict';
import http from 'node:http';
import test, { mock } from 'node:test';

process.env.JWT_SECRET = 'secret-test-admin-guru';

const { db } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');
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

test('API admin guru hanya untuk admin dan menjalankan CRUD akun', async () => {
  const daftar = [
    {
      id: 1,
      nama: 'Admin Sekolah',
      email: 'admin@sekolah.sch.id',
      password_hash: 'hash-admin',
      mapel: '',
      sekolah: 'SMA Negeri 1',
      peran: 'admin',
      status: 'aktif',
      created_at: '2026-12-18T00:00:00.000Z',
    },
  ];
  let idBerikutnya = 2;
  const riwayat = [];

  const aman = ({ password_hash, ...guru }) => guru;

  mock.method(db, 'execute', async (sql, params = {}) => {
    if (sql.includes('FROM riwayat_admin')) return [riwayat];
    if (sql.startsWith('INSERT INTO riwayat_admin')) {
      riwayat.unshift({ id: riwayat.length + 1, aksi: params.aksi, detail: params.detail, admin_nama: 'Admin Sekolah', created_at: '2026-12-18T00:00:00.000Z' });
      return [{ insertId: riwayat.length }];
    }
    if (sql.includes('ORDER BY peran ASC')) return [daftar.map(aman)];
    if (sql.includes('WHERE email = :email')) {
      const ditemukan = daftar.find(
        (guru) => guru.email === params.email
          && (params.kecualiId === null || guru.id !== params.kecualiId),
      );
      return [ditemukan ? [aman(ditemukan)] : []];
    }
    if (sql.startsWith('INSERT INTO guru')) {
      const guru = {
        id: idBerikutnya++,
        nama: params.nama,
        email: params.email,
        password_hash: params.passwordHash,
        mapel: params.mapel,
        sekolah: params.sekolah,
        peran: params.peran,
        status: 'aktif',
        created_at: '2026-12-18T00:00:00.000Z',
      };
      daftar.push(guru);
      return [{ insertId: guru.id }];
    }
    if (sql.includes('SET nama = :nama')) {
      const guru = daftar.find((item) => item.id === params.id);
      Object.assign(guru, {
        nama: params.nama,
        email: params.email,
        mapel: params.mapel,
        sekolah: params.sekolah,
        peran: params.peran,
      });
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('SET status = :status')) {
      daftar.find((item) => item.id === params.id).status = params.status;
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('SET password_hash = :passwordHash')) {
      daftar.find((item) => item.id === params.id).password_hash = params.passwordHash;
      return [{ affectedRows: 1 }];
    }
    if (sql.includes('WHERE id = :id')) {
      const guru = daftar.find((item) => item.id === params.id);
      return [guru ? [aman(guru)] : []];
    }
    return [[]];
  });

  try {
    await denganServer(async (baseUrl) => {
      const tokenGuru = buatToken({ sub: 2, peran: 'guru' }, 60);
      const ditolak = await fetch(`${baseUrl}/api/admin/guru`, {
        headers: { Authorization: `Bearer ${tokenGuru}` },
      });
      assert.equal(ditolak.status, 403);

      const tokenAdmin = buatToken({ sub: 1, peran: 'admin' }, 60);
      const headers = {
        Authorization: `Bearer ${tokenAdmin}`,
        'Content-Type': 'application/json',
      };

      const tambah = await fetch(`${baseUrl}/api/admin/guru`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          nama: 'Guru Baru',
          email: 'BARU@sekolah.sch.id',
          password: 'sandi-baru-123',
          mapel: 'Matematika',
          sekolah: 'SMA Negeri 1',
          peran: 'guru',
        }),
      });
      assert.equal(tambah.status, 201);
      const hasilTambah = await tambah.json();
      assert.equal(hasilTambah.data.email, 'baru@sekolah.sch.id');
      assert.equal(hasilTambah.data.password_hash, undefined);
      assert.match(daftar[1].password_hash, /^scrypt\$/);

      const duplikat = await fetch(`${baseUrl}/api/admin/guru`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          nama: 'Duplikat',
          email: 'baru@sekolah.sch.id',
          password: 'sandi-baru-123',
        }),
      });
      assert.equal(duplikat.status, 409);

      const ubah = await fetch(`${baseUrl}/api/admin/guru/2`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({
          nama: 'Guru Baru Diubah',
          email: 'baru@sekolah.sch.id',
          mapel: 'Fisika',
          sekolah: 'SMA Negeri 1',
          peran: 'guru',
        }),
      });
      assert.equal(ubah.status, 200);
      assert.equal((await ubah.json()).data.mapel, 'Fisika');

      const nonaktif = await fetch(`${baseUrl}/api/admin/guru/2/status`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ status: 'nonaktif' }),
      });
      assert.equal(nonaktif.status, 200);
      assert.equal((await nonaktif.json()).data.status, 'nonaktif');

      const reset = await fetch(`${baseUrl}/api/admin/guru/2/reset-password`, {
        method: 'PUT',
        headers,
        body: JSON.stringify({ password: 'sandi-reset-123' }),
      });
      assert.equal(reset.status, 200);
      assert.match(daftar[1].password_hash, /^scrypt\$/);

      const daftarRes = await fetch(`${baseUrl}/api/admin/guru`, { headers });
      assert.equal(daftarRes.status, 200);
      assert.equal((await daftarRes.json()).data.length, 2);

      const riwayatRes = await fetch(`${baseUrl}/api/admin/guru/riwayat`, { headers });
      assert.equal(riwayatRes.status, 200);
      const dataRiwayat = (await riwayatRes.json()).data;
      assert.equal(dataRiwayat.length, 4);
      assert.equal(dataRiwayat[0].aksi, 'reset_password');
    });
  } finally {
    mock.restoreAll();
  }
});
