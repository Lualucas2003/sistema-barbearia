# ---------- Etapa 1: build do app (Vite) ----------
FROM node:20-alpine AS build
WORKDIR /app

# Instala dependências (usa o lockfile para builds reproduzíveis)
COPY package.json package-lock.json ./
RUN npm ci

# Copia o código e gera a build de produção em /app/dist
COPY . .
RUN npm run build

# ---------- Etapa 2: servidor estático (Nginx) ----------
FROM nginx:alpine AS runner

# Config com fallback de SPA
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Arquivos estáticos gerados na etapa de build
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
