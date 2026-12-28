import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import pg from 'pg';

import type { Creation } from '../../src/store.js';
import type { Voice } from '../../src/voices.js';

import { type AppOptions, buildApp } from '../../src/app.js';
import { createAudioFiles } from '../../src/audio.js';
import { createDatabase } from '../../src/db/client.js';
import { createStore } from '../../src/store.js';
import { createVoices } from '../../src/voices.js';
import { appUrl, ownerUrl } from '../env.js';

export const voice = (id: string, language: 'en' | 'es', enabled = true): Voice => ({
  id,
  name: id,
  language,
  model: `${id}-model`,
  longI: 'never',
  enabled,
});

export const voicesOf = (...voices: Voice[]) =>
  createVoices({
    voices,
    models: Object.fromEntries(voices.map(({ model }) => [model, { credit: 'nobody' }])),
  });

export const VOICES = voicesOf(voice('paco', 'es'), voice('lola', 'es'), voice('karen', 'en'));

const emptyCreations = async (): Promise<void> => {
  // As the owner: the server's role can't delete.
  const owner = new pg.Client({ connectionString: ownerUrl() });
  await owner.connect();
  await owner.query('TRUNCATE app.creations');
  await owner.end();
};

/**
 * A server on mimimi_test, as mimimi_app, with no creations, its own empty audio directory, and a synthesizer that
 * "says" the voice and the text as bytes, and remembers it.
 */
export const harness = async (options: Partial<AppOptions> = {}) => {
  await emptyCreations();
  const db = createDatabase(appUrl(), 'mimimi-tests');
  const audioDir = await mkdtemp(join(tmpdir(), 'mimimi-audio-'));
  const spoken: string[] = [];
  const app = buildApp({
    store: createStore(db),
    files: createAudioFiles(audioDir),
    synthesizer: {
      speak: async (text, { id }) => {
        spoken.push(`${id}: ${text}`);
        return { mp3: Buffer.from(`${id}: ${text}`), durationMs: 1_000 };
      },
      close: async () => {},
    },
    voices: VOICES,
    trustProxy: true,
    origin: 'https://mimimi.example.test',
    limits: { perMinute: 1_000, perHour: 1_000 },
    ...options,
  });
  return {
    app,
    db,
    audioDir,
    spoken,
    create: async (payload: Record<string, unknown>, address = '192.0.2.1') =>
      app.inject({
        method: 'POST',
        url: '/api/creations',
        payload,
        headers: { 'x-forwarded-for': address },
      }),
    creation: async (id: string) =>
      (await app.inject(`/api/creations/${id}`)).json<Omit<Creation, 'audioKey'>>(),
    close: async (): Promise<void> => {
      await app.close();
      await db.destroy();
      await rm(audioDir, { recursive: true });
    },
  };
};
