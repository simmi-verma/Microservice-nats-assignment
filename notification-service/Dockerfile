FROM node:20-alpine AS builder

WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/tsconfig.json ./shared/
COPY shared/src ./shared/src
RUN cd shared && npm install && npm run build

COPY notification-service/package*.json ./notification-service/
COPY notification-service/tsconfig.json ./notification-service/
COPY notification-service/src ./notification-service/src
RUN cd notification-service && npm install && npm run build

FROM node:20-alpine AS runner
WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/dist ./shared/dist
COPY notification-service/package*.json ./notification-service/
COPY notification-service/dist ./notification-service/dist

RUN cd shared && npm install --only=production
RUN cd notification-service && npm install --only=production

CMD ["node", "notification-service/dist/index.js"]
