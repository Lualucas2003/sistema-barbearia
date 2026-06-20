# Imagem única: builda o app (Vite) e roda o servidor Node (API + estáticos).
FROM node:20-alpine
WORKDIR /app

# Dependências (inclui dev, necessárias para o build)
COPY package.json package-lock.json ./
RUN npm ci

# Código + build de produção (gera /app/dist)
COPY . .
RUN npm run build

ENV PORT=8787
EXPOSE 8787

# Sobe a API + serve a build. Requer a env DATABASE_URL.
CMD ["node", "server.mjs"]
