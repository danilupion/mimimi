/** The longest text accepted, in characters: about twenty seconds of speech. */
export const MAX_TEXT = 280;

/** Characters as the database counts them (code points): most emoji are one, not two. */
export const lengthOf = (text: string): number => Array.from(text).length;

/** One line, no control characters, no doubled spaces: what's stored, shown and spoken. */
export const normalizeText = (text: string): string =>
  text
    .normalize('NFC')
    .replace(/[\p{Cc}\s]+/gu, ' ')
    .replace(/\p{Cf}(?<!\u200d)/gu, '')
    .trim();

/** Whether there is anything to say: a letter or a digit, in any script. */
export const isSpeakable = (text: string): boolean => /[\p{L}\p{N}]/u.test(text);

export interface Part {
  text: string;
  /** A vowel that is now an i. */
  swapped: boolean;
}

// On decomposed text: a vowel other than i, and the marks on it (accents, diaereses).
const VOWEL = /([aeouæœø])(\p{Mn}*)/giu;
const ACUTE = '\u0301';

/**
 * The written mimimi, in parts, so the page can point at the swapped letters. Every vowel letter becomes an i, in its
 * case; an acute accent stays, since it marks the stress, and any other mark goes (pingüino: pingiini).
 */
export const mimimiParts = (text: string): Part[] => {
  const parts: Part[] = [];
  const push = (value: string, swapped: boolean): void => {
    if (value !== '') {
      parts.push({ text: value.normalize('NFC'), swapped });
    }
  };
  const decomposed = text.normalize('NFD');
  let end = 0;
  for (const match of decomposed.matchAll(VOWEL)) {
    const [whole, letter = '', marks = ''] = match;
    push(decomposed.slice(end, match.index), false);
    const i = letter === letter.toLowerCase() ? 'i' : 'I';
    push(marks.includes(ACUTE) ? i + ACUTE : i, true);
    end = match.index + whole.length;
  }
  push(decomposed.slice(end), false);
  return parts;
};

/** How many of its letters are swapped. */
export const countSwapped = (text: string): number =>
  mimimiParts(text).filter((part) => part.swapped).length;

export const toMimimi = (text: string): string =>
  mimimiParts(text)
    .map((part) => part.text)
    .join('');
