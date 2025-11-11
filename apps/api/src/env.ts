import path from 'node:path';

import { z } from 'zod';

const EnvSchema = z.object({
  NODE_ENV: z.string().default('development'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().default(3333),
  DATA_DIR: z.string().default('storage'),
  AUDIO_ENGINE: z.enum(['say', 'synth']).default('say'),
  BASE_URL: z.string().url().optional(),
  WEB_APP_ORIGIN: z.string().url().default('http://localhost:5173'),
});

export type AppEnv = ReturnType<typeof loadEnv>;

export const loadEnv = () => {
  const parsed = EnvSchema.parse(process.env);

  const dataDir = path.resolve(process.cwd(), parsed.DATA_DIR);
  const audioDir = path.join(dataDir, 'audio');
  const dbFile = path.join(dataDir, 'mimimi.sqlite');
  const baseUrl = parsed.BASE_URL ?? `http://${parsed.HOST}:${parsed.PORT}`;

  return {
    nodeEnv: parsed.NODE_ENV,
    host: parsed.HOST,
    port: parsed.PORT,
    audioEngine: parsed.AUDIO_ENGINE,
    webAppOrigin: parsed.WEB_APP_ORIGIN,
    dataDir,
    audioDir,
    dbFile,
    baseUrl,
  } as const;
};
