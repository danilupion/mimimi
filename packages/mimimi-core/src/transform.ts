import { DEFAULT_LANGUAGE, normalizeLanguage, SUPPORTED_LANGUAGES } from './languages.js';
import { analyzeRhythm, isClassicVowel, isLetter } from './rhythm.js';
import type { MimimiLanguage, TransformOptions, TransformResult } from './types.js';

const DIRECT_REPLACEMENTS = new Map<string, string>([
  ['a', 'i'],
  ['e', 'i'],
  ['o', 'i'],
  ['u', 'i'],
  ['A', 'I'],
  ['E', 'I'],
  ['O', 'I'],
  ['U', 'I'],
  ['á', 'í'],
  ['é', 'í'],
  ['ó', 'í'],
  ['ú', 'í'],
  ['Á', 'Í'],
  ['É', 'Í'],
  ['Ó', 'Í'],
  ['Ú', 'Í'],
  ['à', 'ì'],
  ['è', 'ì'],
  ['ò', 'ì'],
  ['ù', 'ì'],
  ['À', 'Ì'],
  ['È', 'Ì'],
  ['Ò', 'Ì'],
  ['Ù', 'Ì'],
  ['ä', 'ï'],
  ['ë', 'ï'],
  ['ï', 'ï'],
  ['ö', 'ï'],
  ['ü', 'ï'],
  ['Ä', 'Ï'],
  ['Ë', 'Ï'],
  ['Ï', 'Ï'],
  ['Ö', 'Ï'],
  ['Ü', 'Ï'],
  ['â', 'î'],
  ['ê', 'î'],
  ['î', 'î'],
  ['ô', 'î'],
  ['û', 'î'],
  ['Â', 'Î'],
  ['Ê', 'Î'],
  ['Î', 'Î'],
  ['Ô', 'Î'],
  ['Û', 'Î'],
]);

const isY = (char: string): boolean => char === 'y' || char === 'Y';

const shouldTreatYAsVowel = (chars: string[], index: number): boolean => {
  const next = chars[index + 1];
  if (!next) {
    return true;
  }

  if (!isLetter(next)) {
    return true;
  }

  return !isClassicVowel(next);
};

const sanitise = (text: string, trim: boolean): string => (trim ? text.trim() : text);

const computeLanguage = (language?: MimimiLanguage): MimimiLanguage =>
  normalizeLanguage(language ?? DEFAULT_LANGUAGE);

export const transformPhrase = (input: string, options: TransformOptions = {}): TransformResult => {
  const language = computeLanguage(options.language);
  const sanitised = sanitise(input, options.trim ?? true);
  const characters = Array.from(sanitised);
  const tokens = analyzeRhythm(sanitised);
  const treatYAsVowel = options.treatYAsVowel ?? SUPPORTED_LANGUAGES[language].treatYAsVowel;

  let replacements = 0;

  const transformed = characters
    .map((char, index) => {
      const direct = DIRECT_REPLACEMENTS.get(char);
      if (direct) {
        replacements += 1;
        return direct;
      }

      if (treatYAsVowel && isY(char) && shouldTreatYAsVowel(characters, index)) {
        replacements += 1;
        return char === 'Y' ? 'I' : 'i';
      }

      return char;
    })
    .join('');

  const stats = {
    replacements,
    originalLength: sanitised.length,
    replacementRatio: sanitised.length === 0 ? 0 : replacements / sanitised.length,
  };

  return {
    original: sanitised,
    transformed,
    tokens,
    language,
    stats,
  };
};
