import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The server's settings, from the environment (see .env.example). */
export interface ServerConfig {
  host: string;
  port: number;
  logLevel: string;
  /** mimimi_app's connection string: the server's role, which owns nothing (never the owner's, the migrations'). */
  appDatabaseUrl: string;
  /**
   * Behind a reverse proxy, the visitor's address is the last X-Forwarded-For entry (the one the proxy adds). Only
   * ever used, in memory, to rate-limit; never stored or logged.
   */
  trustProxy: boolean;
  /** Link previews need absolute URLs. */
  origin: string;
  /** The built web app (apps/web/dist). */
  webRoot: string;
  audioDir: string;
  /** No new recordings past this; the ones already made stay. */
  audioMaxBytes: number;
  voicesDir: string;
  /** Threads each synthesis uses. */
  speechThreads: number;
}

const LOG_LEVELS = ['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'];

const flag = (value: string | undefined, name: string): boolean => {
  if (value === undefined || value === '') {
    return false;
  }
  if (!['true', 'false', '1', '0'].includes(value)) {
    throw new Error(`${name} must be true or false`);
  }
  return value === 'true' || value === '1';
};

const integer = (
  value: string | undefined,
  fallback: number,
  name: string,
  min: number,
  max: number,
): number => {
  const parsed = value === undefined || value === '' ? fallback : Number(value);
  if (!Number.isInteger(parsed) || parsed < min || parsed > max) {
    throw new Error(`${name} must be an integer between ${min} and ${max}`);
  }
  return parsed;
};

const required = (env: NodeJS.ProcessEnv, name: string): string => {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} is not set`);
  }
  return value;
};

const defaultWebRoot = (): string => {
  const require = createRequire(import.meta.url);
  return join(dirname(require.resolve('@mimimi/web/package.json')), 'dist');
};

/** .data, in the repository. The image sets both directories. */
const localData = (name: string): string =>
  fileURLToPath(new URL(`../../../.data/${name}`, import.meta.url));

export const loadConfig = (env: NodeJS.ProcessEnv): ServerConfig => {
  const logLevel = env.LOG_LEVEL ?? 'info';
  if (!LOG_LEVELS.includes(logLevel)) {
    throw new Error(`LOG_LEVEL must be one of ${LOG_LEVELS.join(', ')}`);
  }
  const port = integer(env.PORT, 3000, 'PORT', 1, 65_535);
  const origin = env.PUBLIC_ORIGIN?.replace(/\/$/u, '') || `http://localhost:${port}`;
  if (!/^https?:\/\/[^/]+$/u.test(origin)) {
    throw new Error('PUBLIC_ORIGIN must be an origin such as https://mimimi.example.org');
  }
  return {
    host: env.HOST ?? '127.0.0.1',
    port,
    logLevel,
    appDatabaseUrl: required(env, 'APP_DATABASE_URL'),
    trustProxy: flag(env.TRUST_PROXY, 'TRUST_PROXY'),
    origin,
    webRoot: env.WEB_ROOT ? resolve(env.WEB_ROOT) : defaultWebRoot(),
    audioDir: env.AUDIO_DIR ? resolve(env.AUDIO_DIR) : localData('audio'),
    audioMaxBytes: integer(env.AUDIO_MAX_MB, 2_000, 'AUDIO_MAX_MB', 1, 1_000_000) * 1024 * 1024,
    voicesDir: env.VOICES_DIR ? resolve(env.VOICES_DIR) : localData('voices'),
    speechThreads: integer(env.SPEECH_THREADS, 2, 'SPEECH_THREADS', 1, 64),
  };
};
