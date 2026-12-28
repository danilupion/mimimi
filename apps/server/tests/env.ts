import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const envFile = `${root}.env`;
if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

const required = (name: string): string => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Copy .env.example to .env and run \`pnpm db:up\`.`);
  }
  return value;
};

/** mimimi_owner on mimimi_test: the migrations run as the owner, as in production. */
export const ownerUrl = (): string => required('TEST_DATABASE_URL');

/** mimimi_app on mimimi_test: the server's role, so the tests also prove its grants are enough. */
export const appUrl = (): string => required('TEST_APP_DATABASE_URL');

export const migrationsDir = `${root}db/migrations`;

export const voicesDir = process.env.VOICES_DIR || `${root}.data/voices`;
