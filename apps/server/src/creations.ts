import type { Language } from '@mimimi/domain/languages';

import { createHash, randomInt } from 'node:crypto';

import type { Synthesizer } from './speech/synthesizer.js';
import type { Creation, Store } from './store.js';
import type { Voice, Voices } from './voices.js';

import { type AudioFiles, FullError } from './audio.js';
import { MAX_SOUNDS } from './speech/limits.js';

/**
 * Raise it when the same text and voice should sound different from now on (a change in src/speech). New creations
 * get the new sound; the ones already made keep theirs.
 */
const RECIPE = 1;

// Base58: no 0/O or l/I to confuse, and nothing a messaging app would leave out of a link.
const ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const ID_LENGTH = 11;
const ID = /^[1-9A-HJ-NP-Za-km-z]{11}$/u;

const newId = (): string =>
  Array.from({ length: ID_LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');

const audioKeyOf = (text: string, voice: Voice): string =>
  createHash('sha256')
    .update(
      JSON.stringify([RECIPE, voice.language, voice.model, voice.speaker ?? 0, voice.longI, text]),
    )
    .digest('hex');

export interface Creations {
  /**
   * Nothing when the text has nothing to say. A TooLongError when it would take too long to say, and a FullError when
   * there's no room for another recording.
   */
  create: (text: string, voice: Voice) => Promise<Creation | undefined>;
  find: (id: string) => Promise<Creation | undefined>;
  audio: (creation: Creation) => Promise<Buffer>;
}

export const createCreations = ({
  store,
  files,
  synthesizer,
  voices,
}: {
  store: Store;
  files: AudioFiles;
  synthesizer: Synthesizer;
  voices: Voices;
}): Creations => {
  /**
   * One at a time for each recording: a voice never says anything twice exactly alike, so two people making the same one
   * at once must not replace each other's.
   */
  const turns = new Map<string, Promise<unknown>>();
  const inTurn = async <T>(key: string, task: () => Promise<T>): Promise<T> => {
    const turn = (turns.get(key) ?? Promise.resolve()).then(task, task);
    turns.set(key, turn);
    try {
      return await turn;
    } finally {
      if (turns.get(key) === turn) {
        turns.delete(key);
      }
    }
  };

  /** Says it and keeps the file. */
  const record = async (text: string, voice: Voice, key: string, maxSounds?: number) => {
    const spoken = await synthesizer.speak(text, voice, maxSounds);
    if (spoken) {
      await files.write(key, spoken.mp3);
    }
    return spoken;
  };

  /** The limits are for new recordings only: a creation is permanent, so a lost one is always said again. */
  const recordNew = async (text: string, voice: Voice, key: string) => {
    if (await files.full()) {
      throw new FullError();
    }
    return record(text, voice, key, MAX_SOUNDS);
  };

  const voiceOf = (language: Language, id: string): Voice => {
    const voice = voices.pick(language, id) ?? voices.pick(language);
    if (!voice) {
      throw new Error(`No voice for ${language}`);
    }
    return voice;
  };

  return {
    create: async (text, voice) => {
      const audioKey = audioKeyOf(text, voice);
      return inTurn(audioKey, async () => {
        // Said before in this voice: a new link to the same file (which `audio` makes again if it's lost).
        const durationMs =
          (await store.durationOf(audioKey)) ??
          (await recordNew(text, voice, audioKey))?.durationMs;
        if (durationMs === undefined) {
          return undefined;
        }
        const creation: Creation = {
          id: newId(),
          text,
          language: voice.language,
          voice: voice.id,
          audioKey,
          durationMs,
        };
        await store.create(creation);
        return creation;
      });
    },

    find: async (id) => (ID.test(id) ? store.find(id) : undefined),

    // The file may be gone (a database restored without its volume): the creation is said again, in its own voice, or
    // in its language's default one if that voice is gone too.
    audio: async ({ text, language, voice, audioKey }) => {
      const mp3 =
        (await files.read(audioKey)) ??
        (await inTurn(
          audioKey,
          async () =>
            // Someone else may have had it made meanwhile.
            (await files.read(audioKey)) ??
            (await record(text, voiceOf(language, voice), audioKey))?.mp3,
        ));
      if (!mp3) {
        throw new Error('A creation has nothing to say');
      }
      return mp3;
    },
  };
};
