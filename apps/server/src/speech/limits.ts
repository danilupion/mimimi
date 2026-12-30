/**
 * The longest a new text may be once it's phonemes, which is what speaking it costs: 280 letters are some 350, but 280
 * digits or Chinese characters are read out as words, over 1,200, and take gigabytes. This many need about 900 MB.
 */
export const MAX_SOUNDS = 600;

/** Short enough to write, too long to say. */
export class TooLongError extends Error {
  constructor() {
    super('The text takes too long to say');
  }
}
