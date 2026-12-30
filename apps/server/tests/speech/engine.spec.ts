import { beforeAll, describe, expect, it } from 'vitest';

import { createEngine, type Engine } from '../../src/speech/engine.js';
import { MAX_SOUNDS, TooLongError } from '../../src/speech/limits.js';
import { loadVoices } from '../../src/voices.js';
import { voicesDir } from '../env.js';

const TEXTS = {
  es: '¡No me gusta que me hables así, murciélago!',
  en: "I don't want to clean my room, brother!",
};

let engine: Engine;
beforeAll(async () => {
  engine = await createEngine({ voicesDir, threads: 2 });
});

describe('every enabled voice', () => {
  it.each(loadVoices().enabled.map((voice) => [voice.id, voice] as const))(
    '%s says it, as an MP3 of a sensible length',
    async (_id, voice) => {
      const said = await engine.speak(TEXTS[voice.language], voice);
      // An MPEG frame's sync word.
      expect(said?.mp3.readUInt16BE(0) ?? 0).toBeGreaterThanOrEqual(0xffe0);
      expect(said?.durationMs).toBeGreaterThan(1_200);
      expect(said?.durationMs).toBeLessThan(6_000);
      // 64 kbps: 8 bytes a millisecond.
      expect((said?.mp3.length ?? 0) / (said?.durationMs ?? 1)).toBeCloseTo(8, 0);
    },
  );

  // Each of these is 280 characters or fewer, and gigabytes of memory if it's said.
  it.each([
    ['Chinese characters', '漢'.repeat(280)],
    ['numbers', '777777 '.repeat(40)],
    ['initials', 'WWW '.repeat(70)],
  ])('refuses a text of %s, whose names take minutes to say', async (_what, text) => {
    for (const voice of loadVoices().enabled) {
      await expect(engine.speak(text, voice, MAX_SOUNDS)).rejects.toBeInstanceOf(TooLongError);
    }
  });

  it('says the longest ordinary text', async () => {
    for (const voice of loadVoices().enabled) {
      const text = `${TEXTS[voice.language]} `.repeat(7).slice(0, 280);
      const said = await engine.speak(text, voice, MAX_SOUNDS);
      expect(said?.durationMs).toBeGreaterThan(10_000);
    }
  });

  it('says nothing when there is nothing to say', async () => {
    const [voice] = loadVoices().enabled;
    expect(voice && (await engine.speak('😀 …', voice))).toBeUndefined();
  });
});
