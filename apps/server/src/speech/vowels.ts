import type { Language } from '@mimimi/domain/languages';

/**
 * The spoken mimimi. Every vowel sound in espeak-ng's IPA becomes a Spanish i, [i]; consonants, stress and the number
 * of syllables stay, so the sentence keeps its rhythm.
 *
 * On sounds rather than letters: "time" is said "teem", not "teemee", and the u of "que" stays silent.
 */
const VOWEL = 'aæɐɑɒɔəɛɜɤeiɨɪoøœɵuʉʊɯʌyʏᵻ';

const RULES: Array<[RegExp, string]> = [
  // Diphthongs are one syllable, so one i: hoy, rey, aunque; time, phone, now.
  [new RegExp(`[${VOWEL}][ɪʊ](?!ː)`, 'gu'), 'i'],
  // English r-coloured vowels keep their r: water, bird.
  [/[ɚɝ]/gu, 'iɹ'],
  [/ɜː?ɹ?/gu, 'iɹ'],
  // A consonant that is a syllable by itself (button, bottle) gets the vowel it lacks.
  [/([lmnŋ])\u0329/gu, 'i$1'],
  [new RegExp(`[${VOWEL}]ː?`, 'gu'), 'i'],
];

export const toMimimiSounds = (ipa: string, language: Language): string => {
  let sounds = ipa
    .normalize('NFD')
    // Nasal vowels (from French words) are plain ones here.
    .replace(/\u0303/gu, '');
  for (const [pattern, replacement] of RULES) {
    sounds = sounds.replace(pattern, replacement);
  }
  // In Spanish, w is the u of bueno, cuando or agua, a vowel said fast: it becomes the i said fast, j (biini). In
  // English it's a consonant: want, away.
  return language === 'es' ? sounds.replace(/w/gu, 'j') : sounds;
};

/** Long i's where a voice says them better (voices.json, `longI`). */
export const lengthenI = (sounds: string, longI: 'always' | 'never' | 'stressed'): string => {
  switch (longI) {
    case 'never':
      return sounds;
    case 'always':
      return sounds.replace(/i/gu, 'iː');
    case 'stressed':
      return sounds.replace(/([ˈˌ][^i\s]*)i/gu, '$1iː');
  }
};
