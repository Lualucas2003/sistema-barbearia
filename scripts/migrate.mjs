// Aplica db/schema.sql no banco PostgreSQL.
// A conexão vem do .env (DATABASE_URL). Nunca commite credenciais no código.
import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import pg from 'pg';

const __dirname = dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
  console.error('Defina DATABASE_URL no .env (veja .env.example).');
  process.exit(1);
}

const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false,
});

const sql = readFileSync(join(__dirname, '..', 'db', 'schema.sql'), 'utf8');

try {
  await client.connect();
  console.log('Conectado. Aplicando schema...');
  await client.query(sql);
  const { rows } = await client.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name",
  );
  console.log('OK! Tabelas no banco:');
  for (const r of rows) console.log(' -', r.table_name);
} catch (err) {
  console.error('ERRO:', err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
