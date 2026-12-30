import { afterEach, describe, expect, it } from 'vitest';

import { buildApp } from './app.js';
import { createVoices } from './voices.js';

const voice = (language: 'en' | 'es') => ({
  id: language,
  name: language,
  language,
  model: 'm',
  longI: 'never',
  enabled: true,
});

let lines: string[] = [];
const app = buildApp({
  store: {
    create: async () => {},
    find: async () => undefined,
    durationOf: async () => undefined,
    connectedAsOwner: async () => false,
  },
  files: { full: async () => false, read: async () => undefined, write: async () => {} },
  synthesizer: { speak: async () => undefined, close: async () => {} },
  voices: createVoices({ voices: [voice('es'), voice('en')], models: { m: { credit: '' } } }),
  trustProxy: false,
  origin: 'https://mimimi.example.test',
  logger: { level: 'trace', stream: { write: (line: string) => void lines.push(line) } },
});
afterEach(() => {
  lines = [];
});

describe('a request for something that is not there', () => {
  it.each([
    ['POST', '/m/abcdefghijk'],
    ['PUT', '/api/creations/abcdefghijk'],
    ['POST', '/?said=abcdefghijk'],
  ] as const)('%s %s leaves its URL out of the logs and the answer', async (method, url) => {
    const response = await app.inject({ method, url });
    expect(response.statusCode).toBe(404);
    expect(response.headers['x-content-type-options']).toBe('nosniff');
    expect(response.body).not.toContain('abcdefghijk');
    expect(lines.join()).toContain('"route":"unmatched"');
    expect(lines.join()).not.toContain('abcdefghijk');
  });
});
