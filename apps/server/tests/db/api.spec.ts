import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { createAudioFiles } from '../../src/audio.js';
import { MAX_SOUNDS, TooLongError } from '../../src/speech/limits.js';
import { BusyError } from '../../src/speech/synthesizer.js';
import { harness, voice, voicesOf } from './harness.js';

let server: Awaited<ReturnType<typeof harness>>;
afterEach(async () => {
  await server.close();
});

const idOf = (response: { json: () => { id: string } }): string => response.json().id;
const audioOf = (id: string) => `/api/creations/${id}/audio.mp3`;

describe('making a creation', () => {
  it('gives it a link of its own, and keeps its text, language and voice', async () => {
    server = await harness();
    const response = await server.create({
      text: '  ¡No me  hables así! ',
      language: 'es',
      voice: 'lola',
    });
    expect(response.statusCode).toBe(201);
    const id = idOf(response);
    expect(id).toMatch(/^[1-9A-HJ-NP-Za-km-z]{11}$/u);
    expect(await server.creation(id)).toEqual({
      id,
      text: '¡No me hables así!',
      language: 'es',
      voice: 'lola',
      durationMs: 1_000,
    });
    expect((await server.app.inject(audioOf(id))).body).toBe('lola: ¡No me hables así!');
  });

  it("uses the language's first voice when none is asked for", async () => {
    server = await harness();
    const id = idOf(await server.create({ text: 'hello', language: 'en' }));
    expect(await server.creation(id)).toMatchObject({ voice: 'karen' });
  });

  it('says the same words in the same voice once, under two links', async () => {
    server = await harness();
    const first = idOf(await server.create({ text: 'hola', language: 'es' }));
    const second = idOf(await server.create({ text: 'hola', language: 'es' }));
    await server.create({ text: 'hola', language: 'es', voice: 'lola' });
    expect(first).not.toBe(second);
    expect(server.spoken).toEqual(['paco: hola', 'lola: hola']);
    expect((await server.app.inject(audioOf(second))).body).toBe('paco: hola');
  });

  it.each([
    ['no text', { language: 'es' }, 400, 'invalid'],
    ['281 characters', { text: 'a'.repeat(281), language: 'es' }, 400, 'invalid'],
    ['a language it does not speak', { text: 'salut', language: 'fr' }, 400, 'invalid'],
    [
      'a voice that does not exist',
      { text: 'hola', language: 'es', voice: 'x' },
      400,
      'unknownVoice',
    ],
    [
      "another language's voice",
      { text: 'hola', language: 'es', voice: 'karen' },
      400,
      'unknownVoice',
    ],
    ['only marks', { text: '¿¡...!?', language: 'es' }, 422, 'nothingToSay'],
    ['only emoji', { text: '😀', language: 'es' }, 422, 'nothingToSay'],
  ])('refuses %s', async (_what, payload, status, error) => {
    server = await harness();
    const response = await server.create(payload);
    expect(response.statusCode).toBe(status);
    expect(response.json()).toEqual({ error });
    expect(server.spoken).toEqual([]);
  });

  it('accepts 280 characters, counted as people do', async () => {
    server = await harness();
    const response = await server.create({ text: 'a😀'.repeat(140), language: 'es' });
    expect(response.statusCode).toBe(201);
  });

  it('counts per visitor, by the address the proxy adds', async () => {
    server = await harness({ limits: { perMinute: 2, perHour: 100 } });
    const create = async (address: string) =>
      (await server.create({ text: 'hola', language: 'es' }, address)).statusCode;
    expect(await create('192.0.2.1')).toBe(201);
    expect(await create('192.0.2.1')).toBe(201);
    // The first entry is whatever the client wrote.
    expect(await create('203.0.113.9, 192.0.2.1')).toBe(429);
    expect(await create('192.0.2.2')).toBe(201);
  });

  it('says so when too many are waiting, or the speech fails, and keeps nothing', async () => {
    let failure: Error = new BusyError();
    server = await harness({
      synthesizer: { speak: async () => Promise.reject(failure), close: async () => {} },
    });
    const busy = await server.create({ text: 'hola', language: 'es' });
    expect([busy.statusCode, busy.json(), busy.headers['retry-after']]).toEqual([
      503,
      { error: 'busy' },
      '10',
    ]);
    failure = new Error('secret detail');
    const failed = await server.create({ text: 'hola', language: 'es' });
    expect([failed.statusCode, failed.json()]).toEqual([500, { error: 'unexpected' }]);
    const rows = await server.db.selectFrom('app.creations').select('id').execute();
    expect(rows).toEqual([]);
  });
});

describe('the limits on new recordings', () => {
  it('refuse a text that takes too long to say, and keep nothing', async () => {
    server = await harness({
      synthesizer: {
        speak: async () => Promise.reject(new TooLongError()),
        close: async () => {},
      },
    });
    const response = await server.create({ text: '7'.repeat(280), language: 'es' });
    expect([response.statusCode, response.json()]).toEqual([422, { error: 'tooLong' }]);
    expect(await server.db.selectFrom('app.creations').select('id').execute()).toEqual([]);
  });

  it('are for new ones: when full, what was said before still gets links, and is said again if lost', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'mimimi-full-'));
    const asked: Array<number | undefined> = [];
    server = await harness({
      files: createAudioFiles(dir, 1),
      synthesizer: {
        speak: async (text, _voice, maxSounds) => {
          asked.push(maxSounds);
          return { mp3: Buffer.from(text), durationMs: 1_000 };
        },
        close: async () => {},
      },
    });
    const id = idOf(await server.create({ text: 'hola', language: 'es' }));
    const refused = await server.create({ text: 'adiós', language: 'es' });
    expect([refused.statusCode, refused.json()]).toEqual([503, { error: 'full' }]);
    expect((await server.create({ text: 'hola', language: 'es' })).statusCode).toBe(201);

    await rm(dir, { recursive: true });
    expect((await server.app.inject(audioOf(id))).body).toBe('hola');
    expect(asked).toEqual([MAX_SOUNDS, undefined]);
    await rm(dir, { recursive: true });
  });
});

describe('a creation is permanent', () => {
  it('keeps its sound when the voices change, and is said again if its file is lost', async () => {
    server = await harness();
    const id = idOf(await server.create({ text: 'hola', language: 'es', voice: 'lola' }));
    await rm(server.audioDir, { recursive: true });
    expect((await server.app.inject(audioOf(id))).body).toBe('lola: hola');
    expect(server.spoken).toEqual(['lola: hola', 'lola: hola']);
    // And the file is back.
    await server.app.inject(audioOf(id));
    expect(server.spoken).toHaveLength(2);
    expect((await readdir(server.audioDir, { recursive: true })).join()).toMatch(
      /[0-9a-f]{64}\.mp3$/u,
    );
  });

  // The voices never say anything twice exactly alike, so a second recording would change the first one's sound.
  it('is said once, however many make it or open it at the same moment', async () => {
    server = await harness();
    const { create, app, spoken, audioDir } = server;
    const all = await Promise.all(
      Array.from({ length: 5 }, async () => create({ text: 'hola', language: 'es' })),
    );
    expect(new Set(all.map(idOf)).size).toBe(5);
    expect(spoken).toHaveLength(1);

    await rm(audioDir, { recursive: true });
    await Promise.all(all.map(async (response) => app.inject(audioOf(idOf(response)))));
    expect(spoken).toHaveLength(2);
  });

  it("is said by its language's default voice if both its file and its voice are gone", async () => {
    server = await harness();
    // A creation from before Lola was replaced.
    await server.db
      .insertInto('app.creations')
      .values({
        id: 'abcdefghijk',
        text: 'hola',
        language: 'es',
        voice: 'retired',
        audio_key: 'a'.repeat(64),
        duration_ms: 900,
      })
      .execute();
    expect((await server.app.inject(audioOf('abcdefghijk'))).body).toBe('paco: hola');
  });

  it("can't be changed or deleted by the server's role", async () => {
    server = await harness();
    await server.create({ text: 'hola', language: 'es' });
    await expect(server.db.deleteFrom('app.creations').execute()).rejects.toThrow(
      /permission denied/u,
    );
    await expect(
      server.db.updateTable('app.creations').set({ text: 'adiós' }).execute(),
    ).rejects.toThrow(/permission denied/u);
  });
});

describe('the audio', () => {
  it('is served whole or in ranges, as Safari needs', async () => {
    server = await harness();
    const url = audioOf(idOf(await server.create({ text: 'hola', language: 'es' })));
    const whole = await server.app.inject(url);
    expect(whole.statusCode).toBe(200);
    expect(whole.headers).toMatchObject({
      'content-type': 'audio/mpeg',
      'accept-ranges': 'bytes',
      'content-length': '10',
      'cache-control': 'public, max-age=31536000, immutable',
    });
    const part = await server.app.inject({ url, headers: { range: 'bytes=0-3' } });
    expect([part.statusCode, part.headers['content-range'], part.body]).toEqual([
      206,
      'bytes 0-3/10',
      'paco',
    ]);
    const beyond = await server.app.inject({ url, headers: { range: 'bytes=10-' } });
    expect([beyond.statusCode, beyond.headers['content-range']]).toEqual([416, 'bytes */10']);
  });
});

describe('what is not there', () => {
  it.each(['/api/creations/abcdefghijk', '/api/creations/nope', audioOf('abcdefghijk'), '/api/x'])(
    '%s: 404',
    async (url) => {
      server = await harness();
      const response = await server.app.inject(url);
      expect([response.statusCode, response.json()]).toEqual([404, { error: 'notFound' }]);
    },
  );
});

describe('the voices', () => {
  it('lists the enabled ones', async () => {
    server = await harness({
      voices: voicesOf(voice('a', 'es', false), voice('b', 'es'), voice('c', 'en')),
    });
    expect((await server.app.inject('/api/voices')).json()).toEqual([
      { id: 'b', name: 'b', language: 'es' },
      { id: 'c', name: 'c', language: 'en' },
    ]);
  });
});
