# Front-end Next.js, em três etapas: a imagem final leva só o necessário para rodar.

# 1. Dependências
FROM node:24-alpine AS dependencias
WORKDIR /srv
COPY package.json package-lock.json ./
RUN npm ci

# 2. Build
FROM node:24-alpine AS build
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1
# "1" mostra os botões das contas de demonstração no login. Fica gravado no build.
ARG CONTAS_DEMO=0
ENV NEXT_PUBLIC_CONTAS_DEMO=$CONTAS_DEMO
COPY --from=dependencias /srv/node_modules ./node_modules
COPY . .
RUN npm run build

# 3. Execução
FROM node:24-alpine
WORKDIR /srv
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /srv/.next/standalone ./
COPY --from=build --chown=node:node /srv/.next/static ./.next/static
USER node
EXPOSE 3000
CMD ["node", "server.js"]
