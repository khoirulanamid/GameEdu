import assert from 'node:assert/strict';
import test from 'node:test';

process.env.JWT_SECRET = 'secret-khusus-test';

const { hashPassword, cocokPassword } = await import('../src/utils/password.js');
const { buatToken, verifikasiToken } = await import('../src/utils/token.js');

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
