import assert from 'node:assert/strict';
import test from 'node:test';

process.env.JWT_SECRET = 'secret-khusus-test';

const { hashPassword, cocokPassword } = await import('../src/utils/password.js');
const { buatToken, verifikasiToken } = await import('../src/utils/token.js');
const { authAdmin } = await import('../src/middleware/authAdmin.js');

test('password scrypt cocok dan password salah ditolak', () => {
  const hash = hashPassword('kata-sandi-benar');
  assert.equal(cocokPassword('kata-sandi-benar', hash), true);
  assert.equal(cocokPassword('kata-sandi-salah', hash), false);
});

test('token JWT membawa peran dan kedaluwarsa', () => {
  const token = buatToken({ sub: 7, peran: 'guru' }, 60);
  const payload = verifikasiToken(token);
  assert.equal(payload.sub, 7);
  assert.equal(payload.peran, 'guru');
  assert.ok(payload.exp > payload.iat);
});

function jalankanAuthAdmin(token) {
  return new Promise((resolve) => {
    const req = { get: () => token ? 'Bearer ' + token : '' };
    authAdmin(req, {}, (error) => resolve({ req, error }));
  });
}

test('authAdmin hanya meloloskan token admin', async () => {
  const tanpaToken = await jalankanAuthAdmin('');
  assert.equal(tanpaToken.error.status, 401);

  const guru = await jalankanAuthAdmin(buatToken({ sub: 2, peran: 'guru' }, 60));
  assert.equal(guru.error.status, 403);
  assert.equal(guru.error.message, 'Akses khusus admin');

  const admin = await jalankanAuthAdmin(buatToken({ sub: 1, peran: 'admin' }, 60));
  assert.equal(admin.error, undefined);
  assert.deepEqual(admin.req.admin, { id: 1, peran: 'admin' });
});
