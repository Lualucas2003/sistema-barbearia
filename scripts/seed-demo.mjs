// Cria/atualiza a unidade de DEMONSTRAÇÃO no PostgreSQL.
// - Faz backup das chaves tocadas antes de escrever.
// - ANEXA a unidade (não remove nem altera as existentes).
// - Idempotente: rodar de novo apenas atualiza a demo.
import 'dotenv/config';
import pg from 'pg';
import { writeFileSync } from 'node:fs';

const DEMO_ID = 'unidade-demo';
const UNITS_KEY = 'barbearia:platform:units';
const DATA_KEY = `barbearia:unit:${DEMO_ID}:data`;

// Aceita DATABASE_URL ou as variáveis PG* separadas (mesma regra do server.mjs).
const ssl = process.env.PGSSLMODE === 'require' ? { rejectUnauthorized: false } : false;
const pool = process.env.DATABASE_URL
  ? new pg.Pool({ connectionString: process.env.DATABASE_URL, ssl })
  : new pg.Pool({ ssl });

const iso = (d) => d.toISOString().slice(0, 10);
const today = new Date();
const addDays = (n) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };

// --- Equipe (4 profissionais → aciona a condição "R$5 por barbeiro acima de 2") ---
const barbers = [
  { id: 'dm-b1', name: 'Rafael Lima',   photoUrl: 'https://i.pravatar.cc/150?u=rafael-demo',  email: 'rafael@demo.com',  password: '123', roleId: 'dm-r-gerente' },
  { id: 'dm-b2', name: 'Camila Duarte', photoUrl: 'https://i.pravatar.cc/150?u=camila-demo',  email: 'camila@demo.com',  password: '123', roleId: 'dm-r-prof' },
  { id: 'dm-b3', name: 'Diego Rocha',   photoUrl: 'https://i.pravatar.cc/150?u=diego-demo',   email: 'diego@demo.com',   password: '123', roleId: 'dm-r-prof' },
  { id: 'dm-b4', name: 'Bianca Souza',  photoUrl: 'https://i.pravatar.cc/150?u=bianca-demo',  email: 'bianca@demo.com',  password: '123', roleId: 'dm-r-recepcao' },
];

const services = [
  { id: 'dm-s1', name: 'Corte masculino',        price: 45,  durationMinutes: 30 },
  { id: 'dm-s2', name: 'Corte feminino',         price: 80,  durationMinutes: 60 },
  { id: 'dm-s3', name: 'Barba completa',         price: 35,  durationMinutes: 30 },
  { id: 'dm-s4', name: 'Corte + Barba',          price: 70,  durationMinutes: 60 },
  { id: 'dm-s5', name: 'Coloração',              price: 150, durationMinutes: 90 },
  { id: 'dm-s6', name: 'Hidratação capilar',     price: 90,  durationMinutes: 45 },
  { id: 'dm-s7', name: 'Design de sobrancelha',  price: 30,  durationMinutes: 20 },
  { id: 'dm-s8', name: 'Manicure',               price: 40,  durationMinutes: 45 },
];
const priceOf = (ids) => ids.reduce((s, id) => s + (services.find((x) => x.id === id)?.price ?? 0), 0);

const roles = [
  { id: 'dm-r-gerente',  name: 'Gerente',      modules: ['agendamento','barbeiro','lista','dashboard','servicos','equipe','estoque','agenda'], viewAll: true,  editServices: true,  manageTeam: true },
  { id: 'dm-r-prof',     name: 'Profissional', modules: ['barbeiro','lista'],                                                                    viewAll: false, editServices: false, manageTeam: false },
  { id: 'dm-r-recepcao', name: 'Recepção',     modules: ['agendamento','barbeiro','lista','dashboard'],                                          viewAll: true,  editServices: false, manageTeam: false },
];

// --- Agendamentos espalhados pela semana (passados = completed, futuros = scheduled) ---
const clientes = ['João Pedro','Marina Alves','Lucas Moura','Fernanda Dias','Carlos Nunes','Paula Ribeiro','Thiago Melo','Juliana Castro','André Barros','Renata Lopes','Vitor Hugo','Sofia Martins'];
const horarios = ['09:00','10:00','11:00','14:00','15:00','16:00','17:00'];
const comboServ = [['dm-s1'],['dm-s2'],['dm-s4'],['dm-s3'],['dm-s5'],['dm-s6'],['dm-s1','dm-s3'],['dm-s7'],['dm-s8']];

const appointments = [];
let n = 0;
for (let off = -4; off <= 5; off++) {
  const d = addDays(off);
  if (d.getDay() === 0) continue; // domingo fechado
  const qtd = 2 + (off % 2 === 0 ? 1 : 0);
  for (let i = 0; i < qtd; i++, n++) {
    const serviceIds = comboServ[n % comboServ.length];
    appointments.push({
      id: `dm-a${n}`,
      code: `D${String(100 + n).slice(-3)}`,
      barberId: barbers[n % barbers.length].id,
      serviceIds,
      clientName: clientes[n % clientes.length],
      phone: `(81) 9${String(90000000 + n * 137).slice(0, 8)}`,
      date: iso(d),
      time: horarios[(n + i) % horarios.length],
      price: priceOf(serviceIds),
      status: off < 0 ? 'completed' : 'scheduled',
    });
  }
}

// --- Fila (agenda em lista) de hoje ---
const queue = [
  { id: 'dm-q1', code: 'F2KA', date: iso(today), clientName: 'Marcelo Tavares', phone: '(81) 98811-2200', barberId: 'dm-b1', serviceIds: ['dm-s1'],          price: priceOf(['dm-s1']),          status: 'waiting' },
  { id: 'dm-q2', code: 'F7MB', date: iso(today), clientName: 'Aline Prado',     phone: '(81) 98822-3311', barberId: 'dm-b2', serviceIds: ['dm-s2','dm-s6'], price: priceOf(['dm-s2','dm-s6']), status: 'waiting' },
  { id: 'dm-q3', code: 'F9RC', date: iso(today), clientName: 'Bruno Ferraz',    phone: '(81) 98833-4422', barberId: 'dm-b3', serviceIds: ['dm-s4'],          price: priceOf(['dm-s4']),          status: 'done'    },
];

// --- Histórico de mensalidade (PIX) ---
const monthRef = (d) => `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
const mesPassado = addDays(-30);
const pix = [
  { id: 'dm-p1', date: iso(addDays(-60)), amount: 1158.73, reference: 'Implementação + Mensalidade', monthRef: monthRef(addDays(-60)), includesImplementation: true,  createdAt: addDays(-60).toISOString() },
  { id: 'dm-p2', date: iso(mesPassado),   amount: 458.73,  reference: `Mensalidade ${monthRef(mesPassado)}`, monthRef: monthRef(mesPassado), includesImplementation: false, createdAt: mesPassado.toISOString() },
];

// --- Estoque (inclui item abaixo do mínimo e equipamento com manutenção) ---
const stock = [
  { id: 'dm-e1', name: 'Lâmina descartável',    category: 'Consumível', quantity: 8,  minQuantity: 20, unitPrice: 1.5,  usesPerClient: 1, durabilityValue: 1,  durabilityUnit: 'dias',  createdAt: addDays(-90).toISOString() },
  { id: 'dm-e2', name: 'Shampoo profissional',  category: 'Consumível', quantity: 14, minQuantity: 5,  unitPrice: 38.9, usesPerClient: 4, durabilityValue: 6,  durabilityUnit: 'meses', createdAt: addDays(-80).toISOString() },
  { id: 'dm-e3', name: 'Tinta capilar',         category: 'Consumível', quantity: 22, minQuantity: 6,  unitPrice: 27.5, usesPerClient: 2, durabilityValue: 12, durabilityUnit: 'meses', createdAt: addDays(-70).toISOString() },
  { id: 'dm-e4', name: 'Máquina de corte Wahl', category: 'Equipamento', quantity: 4, minQuantity: 2,  unitPrice: 420,  durabilityValue: 24, durabilityUnit: 'meses', maintenanceIntervalDays: 90, lastMaintenance: iso(addDays(-95)), notes: 'Manutenção vencida', createdAt: addDays(-200).toISOString() },
  { id: 'dm-e5', name: 'Secador profissional',  category: 'Equipamento', quantity: 3, minQuantity: 1,  unitPrice: 350,  durabilityValue: 36, durabilityUnit: 'meses', maintenanceIntervalDays: 180, lastMaintenance: iso(addDays(-20)), createdAt: addDays(-150).toISOString() },
];

const dayConfigs = [
  { date: iso(addDays(7)), isClosed: true, note: 'Feriado — unidade fechada' },
  { date: iso(addDays(3)), isClosed: false, note: 'Atendimento estendido até 20h' },
];

const unitData = { barbers, services, appointments, queue, pix, stock, roles, dayConfigs, shopConfig: { closedDaysOfWeek: [0] } };

const demoUnit = {
  id: DEMO_ID,
  name: 'Barbearia Demonstração',
  tagline: 'Unidade de demonstração',
  segment: 'Barbearia',
  themeId: 'esmeralda',
  themeDark: false,
  ownerEmail: 'demo@sistema.com',
  ownerPassword: 'demo123',
  modules: ['agendamento','barbeiro','lista','pix','estoque','dashboard','servicos','equipe','permissoes','agenda'],
  location: { address: 'Av. Boa Viagem, 1000 — Recife/PE', latitude: -8.1201, longitude: -34.8977 },
  instagram: 'barbearia.demo',
  automationIds: ['aut-whatsapp'],
  billing: { monthlyFee: 350, setupFee: 700, discount: { kind: 'percent', value: 10, scope: 'period', months: 3 } },
  demo: true, // login já vem preenchido na tela de acesso da unidade
  createdAt: new Date().toISOString(),
};

const put = (key, value) =>
  pool.query(
    `INSERT INTO app_kv (chave, valor) VALUES ($1, $2::jsonb)
     ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor, atualizado_em = now()`,
    [key, JSON.stringify(value)],
  );

const { rows } = await pool.query('SELECT chave, valor FROM app_kv WHERE chave = ANY($1)', [[UNITS_KEY, DATA_KEY]]);
const before = Object.fromEntries(rows.map((r) => [r.chave, r.valor]));
const units = before[UNITS_KEY] ?? [];

// Backup antes de qualquer escrita.
const bak = process.argv[2] || 'backup-antes-demo.json';
writeFileSync(bak, JSON.stringify(before, null, 2));
console.log(`Backup salvo em ${bak} (${units.length} unidade(s) preservada(s))`);

if (!Array.isArray(units)) throw new Error('Chave de unidades corrompida — abortando.');

// Preserva as unidades existentes e substitui apenas a demo (se já houver).
const outras = units.filter((u) => u.id !== DEMO_ID);
const jaExistia = units.length !== outras.length;
const novas = [...outras, demoUnit];

await put(UNITS_KEY, novas);
await put(DATA_KEY, unitData);

console.log(jaExistia ? 'Unidade demo ATUALIZADA.' : 'Unidade demo CRIADA.');
console.log('Unidades agora no banco:');
novas.forEach((u) => console.log('  *', u.name, '| id:', u.id, '| modulos:', u.modules.length));
console.log(`\nDados: ${barbers.length} profissionais, ${services.length} serviços, ${appointments.length} agendamentos, ${queue.length} na fila, ${stock.length} itens de estoque, ${pix.length} pagamentos.`);

await pool.end();
