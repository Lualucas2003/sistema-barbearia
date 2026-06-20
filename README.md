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

## Rodar com Docker

Build da imagem (Vite) servida por Nginx:

```bash
docker build -t sistema-barbearia .
docker run -d -p 8080:80 --name sistema-barbearia sistema-barbearia
# Acesse http://localhost:8080
```

Ou com Docker Compose:
```bash
docker compose up -d --build   # http://localhost:8080
docker compose down
```

A imagem é multi-stage: a 1ª etapa builda o app com Node e a 2ª serve os
arquivos estáticos com Nginx (com fallback de rota em [nginx.conf](nginx.conf)).

## Banco de dados

Esquema PostgreSQL (tabelas/colunas em PT-BR) em [db/schema.sql](db/schema.sql).
Configure a conexão no `.env` (`DATABASE_URL`) e aplique com:

```bash
node scripts/migrate.mjs
```

Detalhes do mapeamento em [db/README.md](db/README.md). Hoje os dados do app
ficam no navegador (localStorage), isolados na camada [src/data/store.ts](src/data/store.ts)
e [src/data/central.ts](src/data/central.ts) — pontos únicos para plugar o banco via API.
