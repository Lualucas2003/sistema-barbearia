# Sistema de Barbearia (plataforma modular)

Plataforma com um **sistema pai** (Administração Geral) que cria **unidades** (subsistemas) e libera **módulos** por unidade: agenda por horário, lista de espera, dashboard, estoque, serviços, equipe, configuração de agenda e mensalidade (PIX). Inclui login por unidade, aparência customizável (tema/cor/imagem de fundo) e links públicos.

## Rodar localmente (Node)

**Pré-requisitos:** Node.js

```bash
npm install
npm run dev      # http://localhost:3000
```

Build de produção:
```bash
npm run build    # gera /dist
npm run preview  # serve a build
```

## Backend + banco (dados compartilhados)

Os dados são persistidos no **PostgreSQL** através de uma API (Express) que também
serve a build. Assim os links/dados funcionam em qualquer dispositivo.

Configure a conexão no `.env` (`DATABASE_URL`) e rode a migração uma vez:
```bash
npm run migrate
```

Dev (dois processos): a API e o front separados.
```bash
npm run server   # API em http://localhost:8787
npm run dev      # front em http://localhost:3000 (faz proxy de /api -> 8787)
```
Sem a API rodando, o app cai no localStorage local (por navegador).

## Rodar com Docker (produção)

Imagem única: builda o app e roda o servidor Node (API + estáticos) na porta 8787.

```bash
docker build -t sistema-agendamento .
docker run -d -p 8787:8787 -e DATABASE_URL="postgres://usuario:senha@host:5432/db?sslmode=disable" sistema-agendamento
# Acesse http://localhost:8787
```

Ou com Docker Compose (lê DATABASE_URL do ambiente/.env):
```bash
docker compose up -d --build
```

No EasyPanel: faça o deploy por Dockerfile, exponha a porta **8787** e defina a
variável de ambiente **DATABASE_URL** (e `PGSSLMODE` se necessário).

## Banco de dados

Esquema PostgreSQL (tabelas/colunas em PT-BR) em [db/schema.sql](db/schema.sql).
Configure a conexão no `.env` (`DATABASE_URL`) e aplique com:

```bash
node scripts/migrate.mjs
```

Detalhes do mapeamento em [db/README.md](db/README.md). Hoje os dados do app
ficam no navegador (localStorage), isolados na camada [src/data/store.ts](src/data/store.ts)
e [src/data/central.ts](src/data/central.ts) — pontos únicos para plugar o banco via API.
