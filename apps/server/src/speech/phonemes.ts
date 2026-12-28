import type { Language } from '@mimimi/domain/languages';

import initialize from '@echogarden/espeak-ng-emscripten';

const ESPEAK_VOICES: Record<Language, string> = { es: 'es', en: 'en-us' };

// The marks the voices know how to pause and intone at. espeak-ng drops them, so they're put back.
const PAUSES = /[\s"'«»“”‘’()[\]¡¿–—-]*[.,;:!?…—–][^\p{L}\p{N}]*/gu;
const MARKS: Readonly<Record<string, string>> = { '…': '.', '—': ',', '–': ',' };

// Emoji: espeak-ng would read their names out loud.
const EMOJI =
  /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\p{Join_Control}\p{Variation_Selector}\p{Me}]/gu;

export type Phonemizer = (text: string, language: Language) => string;

/** Text to IPA, with stress and punctuation, through espeak-ng (compiled to WebAssembly). */
export const createPhonemizer = async (): Promise<Phonemizer> => {
  const { eSpeakNGWorker: Espeak } = await initialize();
  const espeak = new Espeak();

  return (text, language) => {
    espeak.set_voice(ESPEAK_VOICES[language]);
    const say = (clause: string): string =>
      /[\p{L}\p{N}]/u.test(clause)
        ? espeak
            .synthesize_ipa(clause)
            .ipa // Words it reads in another language come marked: (en)wiːkɛnd(es).
            .replace(/\([a-z-]+\)/gu, '')
            .replace(/[\p{Join_Control}_]/gu, '')
            .replace(/\u0361/gu, '')
            .replace(/\s+/gu, ' ')
            .trim()
        : '';

    const clean = text.replace(EMOJI, ' ');
    let sounds = '';
    let end = 0;
    for (const pause of clean.matchAll(PAUSES)) {
      // A decimal point or a thousands comma is part of its number.
      if (/\d$/u.test(clean.slice(0, pause.index)) && /^[.,:]$/u.test(pause[0])) {
        if (/^\d/u.test(clean.slice(pause.index + 1))) {
          continue;
        }
      }
      const clause = say(clean.slice(end, pause.index));
      if (clause !== '') {
        const mark = /[!?]/u.exec(pause[0])?.[0] ?? /[.,;:…—–]/u.exec(pause[0])?.[0] ?? '.';
        sounds += `${clause}${MARKS[mark] ?? mark} `;
      }
      end = pause.index + pause[0].length;
    }
    const last = say(clean.slice(end));
    // Without a final mark, the voices cut the last sound short.
    return last === '' ? sounds.trim() : `${sounds}${last}.`;
  };
};
