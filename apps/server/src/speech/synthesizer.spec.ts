import { afterEach, describe, expect, it } from 'vitest';

import type { Voice } from '../voices.js';

import { TooLongError } from './limits.js';
import { BusyError, createSynthesizer, type Synthesizer } from './synthesizer.js';

const VOICE: Voice = {
  id: 'v',
  name: 'V',
  language: 'es',
  model: 'm',
  longI: 'never',
  enabled: true,
};

let synthesizer: Synthesizer;
const start = (limits: { maxWaiting?: number; timeoutMs?: number } = {}): void => {
  synthesizer = createSynthesizer(
    { voicesDir: '', threads: 1, preload: [] },
    { script: new URL('fixtures.worker.mjs', import.meta.url), ...limits },
  );
};
const say = async (text: string): Promise<string | undefined> =>
  (await synthesizer.speak(text, VOICE))?.mp3.toString();
afterEach(async () => {
  await synthesizer.close();
});

describe('the synthesizer', () => {
  it('says texts in turn', async () => {
    start();
    expect(await Promise.all(['a', 'b', 'c'].map(say))).toEqual(['a', 'b', 'c']);
  });

  it.each([
    ['fails', 'fail', /failed/u],
    ['kills the thread', 'crash', /crashed/u],
    ['hangs', 'hang', /No speech after 200 ms/u],
  ])('goes on after a text that %s', async (_what, text, error) => {
    start({ timeoutMs: 200 });
    const bad = say(text);
    const good = say('hola');
    await expect(bad).rejects.toThrow(error);
    expect(await good).toBe('hola');
  });

  it('tells a text that takes too long to say from a failure', async () => {
    start();
    await expect(say('long')).rejects.toBeInstanceOf(TooLongError);
    expect(await say('hola')).toBe('hola');
  });

  it('refuses more than it can queue', async () => {
    start({ maxWaiting: 1, timeoutMs: 200 });
    const [first, second, third] = [say('hang'), say('hola'), say('hola')];
    await expect(third).rejects.toBeInstanceOf(BusyError);
    await expect(first).rejects.toThrow(/No speech/u);
    expect(await second).toBe('hola');
  });

  it('lets nobody wait forever when it closes', async () => {
    start();
    const waiting = [say('hang'), say('hola')];
    const outcomes = Promise.allSettled(waiting);
    await synthesizer.close();
    expect((await outcomes).map((outcome) => outcome.status)).toEqual(['rejected', 'rejected']);
  });
});
