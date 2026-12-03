import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env first if present, then root .env as fallback
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';

const databaseUrl =
  nodeEnv === 'test' && process.env.TEST_DATABASE_URL
    ? process.env.TEST_DATABASE_URL
    : process.env.DATABASE_URL;

const directUrl =
  nodeEnv === 'test' && process.env.TEST_DIRECT_URL
    ? process.env.TEST_DIRECT_URL
    : process.env.DIRECT_URL || databaseUrl;

// Ensure Prisma schema env("DIRECT_URL") is populated when running via app/tests
if (directUrl && !process.env.DIRECT_URL) {
  process.env.DIRECT_URL = directUrl;
}

export function validateEnv() {
  const missing = [];
  if (!databaseUrl) missing.push(nodeEnv === 'test' ? 'DATABASE_URL or TEST_DATABASE_URL' : 'DATABASE_URL');
  if (!process.env.JWT_SECRET) missing.push('JWT_SECRET');

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  try {
    // Validate that APP_TIMEZONE is a valid IANA timezone
    Intl.DateTimeFormat('en-CA', { timeZone: env.APP_TIMEZONE });
  } catch {
    throw new Error(`Invalid APP_TIMEZONE: ${env.APP_TIMEZONE}`);
  }
}

export const env = {
  NODE_ENV: nodeEnv,
  PORT: Number(process.env.PORT) || 5000,
  DATABASE_URL: databaseUrl,
  DIRECT_URL: directUrl,
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '1d',
  COOKIE_NAME: process.env.COOKIE_NAME || 'sweety_token',
  COOKIE_SECURE:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === 'true'
      : nodeEnv === 'production',
  APP_TIMEZONE: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
