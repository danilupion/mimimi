import { LANGUAGES } from '@mimimi/domain/languages';
import { existsSync } from 'node:fs';
import { access, constants, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

import { buildApp } from './app.js';
import { createAudioFiles } from './audio.js';
import { loadConfig } from './config.js';
import { createDatabase } from './db/client.js';
import { createSynthesizer } from './speech/synthesizer.js';
import { createStore } from './store.js';
import { loadVoices } from './voices.js';

const fail = (message: string): never => {
  console.error(message);
  process.exit(1);
};

const config = loadConfig(process.env);
const db = createDatabase(config.appDatabaseUrl);
const store = createStore(db);
const voices = loadVoices();

// The server runs as mimimi_app, which owns nothing: the owner's connection is the migration Job's alone.
if (await store.connectedAsOwner()) {
  fail('APP_DATABASE_URL logs in as the schema owner: use the runtime role (mimimi_app) instead');
}
// Better not to start than to fail someone's first creation.
for (const { model } of voices.enabled) {
  if (!existsSync(join(config.voicesDir, `${model}.onnx`))) {
    fail(`${config.voicesDir} has no ${model}: run \`pnpm voices:fetch\``);
  }
}
await mkdir(config.audioDir, { recursive: true });
await access(config.audioDir, constants.W_OK).catch(() =>
  fail(`Can't write in ${config.audioDir}`),
);

const synthesizer = createSynthesizer({
  voicesDir: config.voicesDir,
  threads: config.speechThreads,
  // Each language's default voice, so the first creation doesn't wait for it.
  preload: LANGUAGES.flatMap((language) => voices.pick(language) ?? []),
});

const app = buildApp({
  store,
  files: createAudioFiles(config.audioDir, config.audioMaxBytes),
  synthesizer,
  voices,
  trustProxy: config.trustProxy,
  origin: config.origin,
  webRoot: config.webRoot,
  logger: { level: config.logLevel },
});

const shutdown = async (): Promise<void> => {
  // Requests under way finish first, speech included.
  await app.close();
  await synthesizer.close();
  await db.destroy();
  process.exit(0);
};
process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());

await app.listen({ host: config.host, port: config.port });
