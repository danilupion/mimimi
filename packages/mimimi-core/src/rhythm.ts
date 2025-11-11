import type { RhythmToken } from './types.js';

const VOWEL_BASES = new Set(['a', 'e', 'i', 'o', 'u']);

const removeDiacritics = (char: string): string =>
  char.normalize('NFD').replace(/[\u0300-\u036f]/gu, '');

export const isLetter = (char: string): boolean => /\p{L}/u.test(char);

export const isWhitespace = (char: string): boolean => /\s/u.test(char);

export const isPunctuation = (char: string): boolean => /[.,!?¡¿;:]/u.test(char);

export const isDigit = (char: string): boolean => /\d/.test(char);

export const isClassicVowel = (char: string): boolean => {
  if (!char) {
    return false;
  }
  const base = removeDiacritics(char).toLowerCase();
  return VOWEL_BASES.has(base);
};

export const analyzeRhythm = (text: string): RhythmToken[] => {
  const tokens: RhythmToken[] = [];

  Array.from(text).forEach((char, index) => {
    if (isWhitespace(char)) {
      tokens.push({
        type: 'pause',
        value: char,
        weight: 0.5,
        index,
      });
      return;
    }

    if (isPunctuation(char)) {
      tokens.push({
        type: 'punctuation',
        value: char,
        weight: 0.3,
        index,
      });
      return;
    }

    if (isDigit(char)) {
      tokens.push({
        type: 'symbol',
        value: char,
        weight: 0.8,
        index,
      });
      return;
    }

    const type = isClassicVowel(char) ? 'vowel' : 'consonant';

    tokens.push({
      type,
      value: char,
      weight: type === 'vowel' ? 1.3 : 1,
      index,
    });
  });

  return tokens;
};
