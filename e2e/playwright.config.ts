import { defineConfig, devices } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { PORT, urls } from './env.ts';

const AUDIO = mkdtempSync(join(tmpdir(), 'mimimi-e2e-'));

// Against the production build (turbo builds the server and the web app first), with the real voices (pnpm
// voices:fetch), on the e2e database that setup.ts rebuilt.
export default defineConfig({
  testDir: './tests',
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  timeout: 15_000,
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // A phone first: links arrive through WhatsApp.
  projects: [
    { name: 'phone', use: { ...devices['Pixel 7'], locale: 'es-ES' } },
    { name: 'desktop', use: { ...devices['Desktop Chrome'], locale: 'en-GB' } },
  ],
  webServer: {
    command: 'node ../apps/server/dist/server.js',
    url: `http://127.0.0.1:${PORT}/healthz`,
    env: {
      HOST: '127.0.0.1',
      PORT: String(PORT),
      APP_DATABASE_URL: urls().app,
      LOG_LEVEL: 'warn',
      // Each test is a visitor of its own (tests/mimimi.spec.ts), so together they don't reach the limits.
      TRUST_PROXY: 'true',
      AUDIO_DIR: AUDIO,
      ...(process.env.VOICES_DIR && { VOICES_DIR: process.env.VOICES_DIR }),
    },
  },
});
