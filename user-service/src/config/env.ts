import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config();

export const ENV = {
  PORT: process.env.PORT || '3001',
  NATS_URL: process.env.NATS_URL || 'nats://localhost:4222',
  NATS_AUTH_TOKEN: process.env.NATS_AUTH_TOKEN || 'secret-nats-token-2026',
  JWT_SECRET: process.env.JWT_SECRET || 'super-secret-jwt-key-2026-production',
  DB_PATH: process.env.DB_PATH || './users.db',
  NODE_ENV: process.env.NODE_ENV || 'development',
};
