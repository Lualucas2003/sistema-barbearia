-- =====================================================================
--  Sistema de Barbearia — Esquema do banco (PostgreSQL) — nomes em PT-BR
--
--  - Toda unidade (subsistema) tem id próprio (uuid) + slug único.
--  - Dados operacionais referenciam a unidade e são removidos junto (CASCADE).
--  - Valores: numeric(10,2). Datas: date. Horas: text "HH:MM".
--  - Os VALORES dos enums seguem o que o app usa em src/types.ts
--    (ex.: status 'scheduled'/'waiting'), para mapear direto.
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;   -- gen_random_uuid()

-- ---------- Limpeza (idempotente: remove versões antigas em inglês e PT) ----------
DROP TABLE IF EXISTS
  appointment_services, appointments, queue_entry_services, queue_entries,
  subscription_payments, unit_automations, unit_modules, stock_items,
  day_configs, shop_closed_days, services, barbers, units, automations, modules,
  agendamento_servicos, agendamentos, fila_servicos, fila_espera,
  pagamentos_mensalidade, unidade_automacoes, unidade_modulos, estoque,
  datas_especiais, dias_fechados, servicos, barbeiros, unidades, automacoes, modulos
CASCADE;

DROP TYPE IF EXISTS
  appointment_status, queue_status, discount_kind, discount_scope, durability_unit,
  status_agendamento, status_fila, desconto_tipo, desconto_vigencia, durabilidade_unidade
CASCADE;

-- Remove funções antigas (versão em inglês)
DROP FUNCTION IF EXISTS set_updated_at() CASCADE;

-- ---------- Tipos enumerados ----------
CREATE TYPE status_agendamento  AS ENUM ('scheduled', 'completed', 'cancelled');
CREATE TYPE status_fila         AS ENUM ('waiting', 'done', 'cancelled');
CREATE TYPE desconto_tipo       AS ENUM ('percent', 'fixed');
CREATE TYPE desconto_vigencia   AS ENUM ('forever', 'period');
CREATE TYPE durabilidade_unidade AS ENUM ('dias', 'semanas', 'meses');

-- Atualiza atualizado_em automaticamente
CREATE OR REPLACE FUNCTION set_atualizado_em() RETURNS trigger AS $$
BEGIN NEW.atualizado_em = now(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

-- =====================================================================
--  NÍVEL PLATAFORMA (sistema pai)
-- =====================================================================

-- Catálogo fixo de módulos.
CREATE TABLE modulos (
  chave   text PRIMARY KEY,
  rotulo  text NOT NULL,
  grupo   text NOT NULL          -- 'Operação' | 'Gestão'
);

-- Catálogo de automações contratáveis (preço somado à mensalidade).
CREATE TABLE automacoes (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome      text NOT NULL,
  descricao text NOT NULL DEFAULT '',
  preco     numeric(10,2) NOT NULL DEFAULT 0,
  criado_em timestamptz NOT NULL DEFAULT now()
);

-- Unidade = subsistema (barbearia/filial). Id próprio + slug único.
CREATE TABLE unidades (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          text NOT NULL,
  slug          text NOT NULL UNIQUE,
  subtitulo     text,
  logo_url      text,
  instagram     text,

  -- Localização
  endereco      text,
  latitude      double precision,
  longitude     double precision,

  -- Login do administrador da unidade
  email_admin   text,
  senha_admin   text NOT NULL DEFAULT '123',

  -- Cobrança / plano
  mensalidade        numeric(10,2) NOT NULL DEFAULT 350,
  taxa_implementacao numeric(10,2) NOT NULL DEFAULT 700,
  desconto_tipo      desconto_tipo,
  desconto_valor     numeric(10,2),
  desconto_vigencia  desconto_vigencia,
  desconto_meses     int,

  -- Aparência — tela dos barbeiros
  tema_id           text NOT NULL DEFAULT 'classico',
  tema_escuro       boolean NOT NULL DEFAULT false,
  fundo_cor         text,
  fundo_imagem_url  text,
  fundo_opacidade   real DEFAULT 1,
  fundo_desfoque    int  DEFAULT 0,

  -- Aparência — tela do cliente (cai na dos barbeiros se nulo)
  cliente_tema_id          text,
  cliente_tema_escuro      boolean,
  cliente_fundo_cor        text,
  cliente_fundo_imagem_url text,
  cliente_fundo_opacidade  real,
  cliente_fundo_desfoque   int,

  criado_em     timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now()
);
CREATE TRIGGER trg_unidades_atualizado BEFORE UPDATE ON unidades
  FOR EACH ROW EXECUTE FUNCTION set_atualizado_em();

-- Módulos liberados por unidade (N:N).
CREATE TABLE unidade_modulos (
  unidade_id   uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  modulo_chave text NOT NULL REFERENCES modulos(chave),
  PRIMARY KEY (unidade_id, modulo_chave)
);

-- Automações contratadas por unidade (N:N).
CREATE TABLE unidade_automacoes (
  unidade_id   uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  automacao_id uuid NOT NULL REFERENCES automacoes(id) ON DELETE CASCADE,
  PRIMARY KEY (unidade_id, automacao_id)
);

-- Pagamentos da MENSALIDADE do sistema feitos pela unidade (PIX).
CREATE TABLE pagamentos_mensalidade (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id           uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  valor                numeric(10,2) NOT NULL,
  pago_em              date NOT NULL,
  referencia           text,            -- "Mensalidade 06/2026 + Implementação"
  mes_referencia       text,            -- "06/2026", se a mensalidade do mês foi incluída
  inclui_implementacao boolean NOT NULL DEFAULT false,
  comprovante_url      text,
  criado_em            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_pgto_unidade ON pagamentos_mensalidade(unidade_id);

-- =====================================================================
--  NÍVEL UNIDADE (dados operacionais)
-- =====================================================================

-- Profissionais (barbeiros) — com login próprio (acesso restrito).
CREATE TABLE barbeiros (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  nome       text NOT NULL,
  foto_url   text,
  email      text,
  senha      text,
  criado_em  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_barbeiros_unidade ON barbeiros(unidade_id);

-- Serviços oferecidos.
CREATE TABLE servicos (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id      uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  nome            text NOT NULL,
  preco           numeric(10,2) NOT NULL DEFAULT 0,
  duracao_minutos int NOT NULL DEFAULT 30,
  criado_em       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_servicos_unidade ON servicos(unidade_id);

-- Agendamentos por HORÁRIO.
CREATE TABLE agendamentos (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id  uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  barbeiro_id uuid REFERENCES barbeiros(id) ON DELETE SET NULL,
  cliente_nome text NOT NULL,
  telefone    text,
  data        date NOT NULL,
  hora        text NOT NULL,                 -- "HH:MM"
  preco       numeric(10,2) NOT NULL DEFAULT 0,
  status      status_agendamento NOT NULL DEFAULT 'scheduled',
  criado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_agend_unidade_data ON agendamentos(unidade_id, data);
CREATE INDEX idx_agend_barbeiro ON agendamentos(barbeiro_id);

-- Serviços de cada agendamento (N:N).
CREATE TABLE agendamento_servicos (
  agendamento_id uuid NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  servico_id     uuid NOT NULL REFERENCES servicos(id) ON DELETE CASCADE,
  PRIMARY KEY (agendamento_id, servico_id)
);

-- Agenda em LISTA (fila de clientes por dia, sem horário fixo).
CREATE TABLE fila_espera (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id  uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  barbeiro_id uuid REFERENCES barbeiros(id) ON DELETE SET NULL,
  codigo      text NOT NULL,                 -- identificador do cliente na fila (ex.: "A3FK")
  cliente_nome text NOT NULL,
  telefone    text,
  data        date NOT NULL,
  preco       numeric(10,2) NOT NULL DEFAULT 0,
  status      status_fila NOT NULL DEFAULT 'waiting',
  criado_em   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_fila_unidade_data ON fila_espera(unidade_id, data);

CREATE TABLE fila_servicos (
  fila_id    uuid NOT NULL REFERENCES fila_espera(id) ON DELETE CASCADE,
  servico_id uuid NOT NULL REFERENCES servicos(id) ON DELETE CASCADE,
  PRIMARY KEY (fila_id, servico_id)
);

-- Controle de estoque (materiais e equipamentos).
CREATE TABLE estoque (
  id                        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  unidade_id                uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  nome                      text NOT NULL,
  categoria                 text,
  quantidade                int NOT NULL DEFAULT 0,
  quantidade_minima         int,
  preco_unitario            numeric(10,2) NOT NULL DEFAULT 0,
  usos_por_cliente          int,
  durabilidade_valor        int,
  durabilidade_unidade      durabilidade_unidade,
  manutencao_intervalo_dias int,
  ultima_manutencao         date,
  observacoes               text,
  criado_em                 timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_estoque_unidade ON estoque(unidade_id);

-- Configuração de agenda: dias fixos fechados (0=Dom ... 6=Sáb).
CREATE TABLE dias_fechados (
  unidade_id uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL CHECK (dia_semana BETWEEN 0 AND 6),
  PRIMARY KEY (unidade_id, dia_semana)
);

-- Datas atípicas / recados (fechado num dia específico ou horário diferente).
CREATE TABLE datas_especiais (
  unidade_id uuid NOT NULL REFERENCES unidades(id) ON DELETE CASCADE,
  data       date NOT NULL,
  fechado    boolean NOT NULL DEFAULT false,
  recado     text,
  PRIMARY KEY (unidade_id, data)
);

-- =====================================================================
--  Estado da aplicação (persistência usada pela API)
--  Guarda os documentos de estado por chave (plataforma e por unidade),
--  espelhando o que o app mantém. As tabelas relacionais acima podem ser
--  preenchidas para relatórios/normalização futura.
-- =====================================================================
CREATE TABLE IF NOT EXISTS app_kv (
  chave         text PRIMARY KEY,
  valor         jsonb NOT NULL,
  atualizado_em timestamptz NOT NULL DEFAULT now()
);

-- =====================================================================
--  Seed do catálogo de módulos
-- =====================================================================
INSERT INTO modulos (chave, rotulo, grupo) VALUES
  ('agendamento', 'Agenda por Horário (Cliente)', 'Operação'),
  ('barbeiro',    'Área do Barbeiro',             'Operação'),
  ('lista',       'Agenda em Lista',              'Operação'),
  ('dashboard',   'Dashboard / Financeiro',       'Gestão'),
  ('pix',         'Mensalidade (PIX)',            'Gestão'),
  ('estoque',     'Controle de Estoque',          'Gestão'),
  ('servicos',    'Serviços',                     'Gestão'),
  ('equipe',      'Equipe',                       'Gestão'),
  ('agenda',      'Configuração de Agenda',       'Gestão')
ON CONFLICT (chave) DO NOTHING;
