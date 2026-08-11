FROM node:20-alpine AS builder

WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/tsconfig.json ./shared/
COPY shared/src ./shared/src
RUN cd shared && npm install && npm run build

COPY user-service/package*.json ./user-service/
COPY user-service/tsconfig.json ./user-service/
COPY user-service/src ./user-service/src
RUN cd user-service && npm install && npm run build

FROM node:20-alpine AS runner
WORKDIR /app

COPY shared/package*.json ./shared/
COPY shared/dist ./shared/dist
COPY user-service/package*.json ./user-service/
COPY user-service/dist ./user-service/dist

RUN cd shared && npm install --only=production
RUN cd user-service && npm install --only=production

CMD ["node", "user-service/dist/index.js"]
