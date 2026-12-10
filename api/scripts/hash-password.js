import { hashPassword } from '../src/utils/password.js';

const password = process.argv[2];
if (!password) {
  console.error('Pakai: npm run hash-password --workspace=@dolan/api -- "kata-sandi"');
  process.exit(1);
}

console.log(hashPassword(password));
