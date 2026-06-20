// API + servidor estático do Sistema de Agendamento.
// Persiste o estado da aplicação no PostgreSQL (tabela app_kv) e serve a build.
import 'dotenv/config';
import express from 'express';
import pg from 'pg';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 8787;

const ssl = process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false;

let pool;
if (process.env.DATABASE_URL) {
  pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl });
} else if (process.env.PGHOST) {
  // Usa as variáveis padrão PGHOST/PGUSER/PGPASSWORD/PGPORT/PGDATABASE.
  pool = new pg.Pool({ ssl });
} else {
  console.error('Defina DATABASE_URL (ou PGHOST/PGUSER/PGPASSWORD/PGPORT/PGDATABASE) no ambiente.');
  process.exit(1);
}

// Garante a tabela de estado (caso a migração não tenha sido rodada).
// Não derruba o processo se o banco estiver indisponível no boot.
try {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS app_kv (
       chave text PRIMARY KEY,
       valor jsonb NOT NULL,
       atualizado_em timestamptz NOT NULL DEFAULT now()
     )`,
  );
  console.log('Banco conectado.');
} catch (err) {
  console.error('Aviso: não foi possível conectar ao banco no boot:', err.message);
  console.error('Verifique PGHOST/PGPORT/PGUSER/PGPASSWORD/PGDATABASE (ou DATABASE_URL).');
}

const app = express();
app.use(express.json({ limit: '15mb' })); // logos/imagens em data URL podem ser grandes

// --- API de estado (key-value JSON) ---
app.get('/api/state', async (_req, res) => {
  try {
    const { rows } = await pool.query('SELECT chave, valor FROM app_kv');
    const out = {};
    for (const r of rows) out[r.chave] = r.valor;
    res.json(out);
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.put('/api/state/:key', async (req, res) => {
  try {
    await pool.query(
      `INSERT INTO app_kv (chave, valor) VALUES ($1, $2::jsonb)
       ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now()`,
      [req.params.key, JSON.stringify(req.body ?? null)],
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.delete('/api/state/:key', async (req, res) => {
  try {
    await pool.query('DELETE FROM app_kv WHERE chave = $1', [req.params.key]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: String(err) });
  }
});

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// --- Arquivos estáticos da build (produção) ---
const dist = join(__dirname, 'dist');
app.use(express.static(dist));
// SPA fallback (rotas client-side / hash)
app.get('*', (_req, res) => res.sendFile(join(dist, 'index.html')));

app.listen(PORT, () => console.log(`Servidor em http://localhost:${PORT}`));
