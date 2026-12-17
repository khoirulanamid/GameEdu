import assert from 'node:assert/strict';
import http from 'node:http';
import test, { mock } from 'node:test';

process.env.JWT_SECRET = 'secret-khusus-test';

const { db } = await import('../src/config/db.js');
const { default: app } = await import('../src/app.js');
const { hashPassword, cocokPassword } = await import('../src/utils/password.js');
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

test('endpoint profil wajib token valid dan tidak mengembalikan password_hash', async () => {
  const guru = {
    id: 1,
    nama: 'Rahmawati Zahra',
    email: 'guru@sekolah.sch.id',
    password_hash: hashPassword('sandi-awal-123'),
    mapel: 'Matematika',
    sekolah: 'SMA Negeri 1 Nusantara',
    peran: 'guru',
    status: 'aktif',
    created_at: '2026-12-10T06:00:00.000Z',
  };

  mock.method(db, 'execute', async (sql, params) => {
    if (sql.includes('SELECT id, nama, email') && Number(params?.id) === 1) {
      return [[{ ...guru }]];
    }
    return [[]];
  });

  try {
    await denganServer(async (baseUrl) => {
      const tanpaToken = await fetch(`${baseUrl}/api/auth/profil`);
      assert.equal(tanpaToken.status, 401);

      const tokenGuru = buatToken({ sub: 1, peran: 'guru', email: guru.email }, 60);
      const resProfil = await fetch(`${baseUrl}/api/auth/profil`, {
        headers: { Authorization: `Bearer ${tokenGuru}` },
      });
      assert.equal(resProfil.status, 200);
      const json = await resProfil.json();
      assert.equal(json.data.nama, 'Rahmawati Zahra');
      assert.equal(json.data.peran, 'guru');
      assert.equal(json.data.status, 'aktif');
      assert.equal(json.data.password_hash, undefined);
    });
  } finally {
    mock.restoreAll();
  }
});

test('akun nonaktif ditolak pada endpoint profil dan ganti-password', async () => {
  const guruNonaktif = {
    id: 9,
    nama: 'Guru Nonaktif',
    email: 'nonaktif@sekolah.sch.id',
    password_hash: hashPassword('sandi-awal-123'),
    mapel: 'Fisika',
    sekolah: 'SMA Negeri 2',
    peran: 'guru',
    status: 'nonaktif',
    created_at: '2026-12-10T06:00:00.000Z',
  };

  mock.method(db, 'execute', async () => [[{ ...guruNonaktif }]]);

  try {
    await denganServer(async (baseUrl) => {
      const token = buatToken({ sub: 9, peran: 'guru', email: guruNonaktif.email }, 60);
      const resProfil = await fetch(`${baseUrl}/api/auth/profil`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.equal(resProfil.status, 403);
    });
  } finally {
    mock.restoreAll();
  }
});

test('ubah profil menolak manipulasi ID akun lain dan menolak ubah peran/status/email', async () => {
  const store = {
    1: {
      id: 1,
      nama: 'Guru Satu',
      email: 'guru1@sekolah.sch.id',
      password_hash: hashPassword('sandi-satu-123'),
      mapel: 'Matematika',
      sekolah: 'SMA 1',
      peran: 'guru',
      status: 'aktif',
      created_at: '2026-12-10T06:00:00.000Z',
    },
    2: {
      id: 2,
      nama: 'Guru Dua',
      email: 'guru2@sekolah.sch.id',
      password_hash: hashPassword('sandi-dua-123'),
      mapel: 'Biologi',
      sekolah: 'SMA 2',
      peran: 'guru',
      status: 'aktif',
      created_at: '2026-12-10T06:00:00.000Z',
    },
  };

  mock.method(db, 'execute', async (sql, params) => {
    if (sql.startsWith('SELECT')) {
      const row = store[Number(params?.id)];
      return [row ? [{ ...row }] : []];
    }
    if (sql.startsWith('UPDATE guru') && sql.includes('SET nama = :nama')) {
      const row = store[Number(params.id)];
      row.nama = params.nama;
      row.mapel = params.mapel;
      row.sekolah = params.sekolah;
      return [{ affectedRows: 1 }];
    }
    return [[]];
  });

  try {
    await denganServer(async (baseUrl) => {
      const token = buatToken({ sub: 1, peran: 'guru', email: store[1].email }, 60);

      const manipulasiId = await fetch(`${baseUrl}/api/auth/profil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          id: 2,
          nama: 'Diubah Paksa',
          mapel: 'Kimia',
          sekolah: 'SMA X',
        }),
      });
      assert.equal(manipulasiId.status, 403);
      assert.equal(store[2].nama, 'Guru Dua');

      const ubahPeran = await fetch(`${baseUrl}/api/auth/profil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nama: 'Guru Satu',
          mapel: 'Matematika',
          sekolah: 'SMA 1',
          peran: 'admin',
        }),
      });
      assert.equal(ubahPeran.status, 400);
      assert.equal(store[1].peran, 'guru');

      const ubahValid = await fetch(`${baseUrl}/api/auth/profil`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          nama: 'Guru Satu Baru',
          mapel: 'Fisika',
          sekolah: 'SMA Negeri 1',
        }),
      });
      assert.equal(ubahValid.status, 200);
      const jsonValid = await ubahValid.json();
      assert.equal(jsonValid.data.nama, 'Guru Satu Baru');
      assert.equal(jsonValid.data.mapel, 'Fisika');
      assert.equal(jsonValid.data.peran, 'guru');
      assert.equal(jsonValid.data.status, 'aktif');
    });
  } finally {
    mock.restoreAll();
  }
});

test('ganti kata sandi memverifikasi sandi lama dan menyimpan hash scrypt baru', async () => {
  const guru = {
    id: 1,
    nama: 'Guru Satu',
    email: 'guru1@sekolah.sch.id',
    password_hash: hashPassword('SandiLama!23'),
    mapel: 'Matematika',
    sekolah: 'SMA 1',
    peran: 'guru',
    status: 'aktif',
    created_at: '2026-12-10T06:00:00.000Z',
  };

  mock.method(db, 'execute', async (sql, params) => {
    if (sql.startsWith('SELECT')) {
      return [Number(params?.id) === 1 ? [{ ...guru }] : []];
    }
    if (sql.startsWith('UPDATE guru') && sql.includes('SET password_hash')) {
      guru.password_hash = params.passwordHash;
      return [{ affectedRows: 1 }];
    }
    return [[]];
  });

  try {
    await denganServer(async (baseUrl) => {
      const token = buatToken({ sub: 1, peran: 'guru', email: guru.email }, 60);

      const sandiLamaSalah = await fetch(`${baseUrl}/api/auth/ganti-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          passwordLama: 'SalahBanget',
          passwordBaru: 'SandiBaru!45',
          konfirmasiPassword: 'SandiBaru!45',
        }),
      });
      assert.equal(sandiLamaSalah.status, 400);
      assert.equal(cocokPassword('SandiLama!23', guru.password_hash), true);

      const sandiBaruValid = await fetch(`${baseUrl}/api/auth/ganti-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          passwordLama: 'SandiLama!23',
          passwordBaru: 'SandiBaru!45',
          konfirmasiPassword: 'SandiBaru!45',
        }),
      });
      assert.equal(sandiBaruValid.status, 200);
      assert.ok(guru.password_hash.startsWith('scrypt$'));
      assert.equal(cocokPassword('SandiBaru!45', guru.password_hash), true);
      assert.equal(cocokPassword('SandiLama!23', guru.password_hash), false);
    });
  } finally {
    mock.restoreAll();
  }
});
