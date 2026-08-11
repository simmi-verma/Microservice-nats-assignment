FROM node:20-alpine AS builder

WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/tsconfig.json ./shared/
COPY shared/src ./shared/src
RUN cd shared && npm install && npm run build

COPY api-gateway/package*.json ./api-gateway/
COPY api-gateway/tsconfig.json ./api-gateway/
COPY api-gateway/src ./api-gateway/src
RUN cd api-gateway && npm install && npm run build

FROM node:20-alpine AS runner
WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/dist ./shared/dist
COPY api-gateway/package*.json ./api-gateway/
COPY api-gateway/dist ./api-gateway/dist

RUN cd shared && npm install --only=production
RUN cd api-gateway && npm install --only=production

EXPOSE 3000
CMD ["node", "api-gateway/dist/index.js"]
