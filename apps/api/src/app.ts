import fastify from 'fastify';
import cors from '@fastify/cors';

import { createAudioRenderer } from './audio/index.js';
import { createErrorHandler } from './errors.js';
import { loadEnv } from './env.js';
import { registerMimimiRoutes } from './routes/mimimi.js';
import { MimimiRepository } from './storage/mimimi-repository.js';
import { createDatabase } from './storage/database.js';
import { MimimiService } from './services/mimimi-service.js';
import { ensureDir } from './utils/fs.js';

export const createApp = async () => {
  const env = loadEnv();
  ensureDir(env.dataDir);
  ensureDir(env.audioDir);

  const db = createDatabase(env.dbFile);
  const repository = new MimimiRepository(db);
  const audioRenderer = createAudioRenderer(env.audioEngine);
  const mimimiService = new MimimiService({
    repository,
    audioRenderer,
    audioDir: env.audioDir,
  });

  const app = fastify({ logger: true });

  app.addHook('onClose', (instance, done) => {
    try {
      db.close();
    } catch (error) {
      instance.log.error(error, 'Failed to close database');
    }
    done();
  });

  app.setErrorHandler(createErrorHandler());

  await app.register(cors, { origin: true });
  await app.register(registerMimimiRoutes, { mimimiService, env });

  app.get('/health', async () => ({ status: 'ok' }));

  return { app, env } as const;
};
