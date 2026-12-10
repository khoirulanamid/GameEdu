import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const mode = process.argv[2] || 'migrate';
if (!['migrate', 'seed'].includes(mode)) {
  throw new Error('Mode harus migrate atau seed');
}

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const apiDir = path.resolve(scriptDir, '..');
const rootDir = path.resolve(apiDir, '..', '..');
dotenv.config({ path: path.join(apiDir, '.env') });

const database = process.env.DB_NAME || 'dolan';
if (!/^[A-Za-z0-9_]+$/.test(database)) {
  throw new Error('DB_NAME hanya boleh berisi huruf, angka, dan garis bawah');
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASS || '',
  multipleStatements: true,
});

try {
  await connection.query(
    `CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`,
  );
  await connection.query(`USE \`${database}\``);

  if (mode === 'migrate') {
    const schemaFile = await readFile(path.join(rootDir, 'sql', 'schema.sql'), 'utf8');
    const schema = schemaFile
      .replace(/CREATE DATABASE IF NOT EXISTS\s+\w+[^;]*;/i, '')
      .replace(/^\s*USE\s+\w+\s*;/im, '');
    await connection.query(schema);
    const [tables] = await connection.query('SHOW TABLES');
    console.log(`Migrate selesai: database ${database}, ${tables.length} tabel siap.`);
  } else {
    const [rows] = await connection.query('SELECT COUNT(*) AS jumlah FROM guru');
    if (rows[0].jumlah > 0) {
      console.log(`Seed dilewati: database ${database} sudah berisi data.`);
    } else {
      const seed = await readFile(path.join(rootDir, 'sql', 'seed.sql'), 'utf8');
      await connection.query(seed);
      console.log(`Seed selesai: data awal masuk ke database ${database}.`);
    }
  }
} finally {
  await connection.end();
}
