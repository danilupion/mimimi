import type { Voice } from '../voices.js';
import type { Mp3 } from './mp3.js';

import { toMp3 } from './mp3.js';
import { createPhonemizer } from './phonemes.js';
import { loadPiper, type Piper } from './piper.js';
import { lengthenI, toMimimiSounds } from './vowels.js';

export interface EngineOptions {
  voicesDir: string;
  threads: number;
}

export interface Engine {
  /** Loads a voice before it's asked for. */
  load: (voice: Voice) => Promise<void>;
  /** Nothing when the text has nothing to say. */
  speak: (text: string, voice: Voice) => Promise<Mp3 | undefined>;
}

/** Text to its mimimi, spoken: phonemes, vowels swapped, voice, MP3. */
export const createEngine = async ({ voicesDir, threads }: EngineOptions): Promise<Engine> => {
  const phonemize = await createPhonemizer();
  // Each model loads once, when first needed, and stays (about 100 MB each). Voices can share one.
  const models = new Map<string, Promise<Piper>>();
  const model = (name: string): Promise<Piper> => {
    let loading = models.get(name);
    if (!loading) {
      loading = loadPiper(voicesDir, name, threads);
      loading.catch(() => models.delete(name));
      models.set(name, loading);
    }
    return loading;
  };

  return {
    load: async (voice) => {
      await model(voice.model);
    },
    speak: async (text, voice) => {
      const sounds = lengthenI(
        toMimimiSounds(phonemize(text, voice.language), voice.language),
        voice.longI,
      );
      if (sounds === '') {
        return undefined;
      }
      const piper = await model(voice.model);
      return toMp3(await piper(sounds, voice.speaker));
    },
  };
};
