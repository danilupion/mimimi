import { beforeAll, describe, expect, it } from 'vitest';

import { createEngine, type Engine } from '../../src/speech/engine.js';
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

  it('says nothing when there is nothing to say', async () => {
    const [voice] = loadVoices().enabled;
    expect(voice && (await engine.speak('😀 …', voice))).toBeUndefined();
  });
});
