import { describe, expect, it } from 'vitest';

import { lengthenI, toMimimiSounds } from './vowels.js';

// The IPA is espeak-ng's own, for the words on the left.
describe('toMimimiSounds', () => {
  it.each([
    [
      'no me gusta que me hables así',
      'nˈo me ɣˈusta ke me ˈaβles asˈi',
      'nˈi mi ɣˈisti ki mi ˈiβlis isˈi',
    ],
    ['tienes, cuarto, bueno', 'tjˈenes kwˈaɾto bwˈeno', 'tjˈinis kjˈiɾti bjˈini'],
    ['rey, hoy, aunque, Europa', 'rˈeɪ ˈoɪ ˈaʊnke eʊɾˈopa', 'rˈi ˈi ˈinki iɾˈipi'],
    ['caer, leer (two syllables)', 'kaˈeɾ leˈeɾ', 'kiˈiɾ liˈiɾ'],
    ['pingüino', 'pˌiŋɡuˈino', 'pˌiŋɡiˈini'],
  ])('Spanish: %s', (_words, ipa, expected) => {
    expect(toMimimiSounds(ipa, 'es')).toBe(expected);
  });

  it.each([
    ["I don't want to", 'aɪ dˈoʊnt wˈɔnt tə', 'i dˈint wˈint ti'],
    ['clean my room', 'klˈiːn maɪ ɹˈuːm', 'klˈin mi ɹˈim'],
    ['time, now, boy', 'tˈaɪm nˈaʊ bˈɔɪ', 'tˈim nˈi bˈi'],
    ['bird, water', 'bˈɜːd wˈɔːɾɚ', 'bˈiɹd wˈiɾiɹ'],
    ['fire (two syllables)', 'fˈaɪɚ', 'fˈiiɹ'],
    ['button, little', 'bˈʌʔn̩ lˈɪɾəl', 'bˈiʔin lˈiɾil'],
    ['music, queen, one', 'mjˈuːzɪk kwˈiːn wˈʌn', 'mjˈizik kwˈin wˈin'],
  ])('English: %s', (_words, ipa, expected) => {
    expect(toMimimiSounds(ipa, 'en')).toBe(expected.normalize('NFD'));
  });
});

describe('lengthenI', () => {
  it('lengthens none, the stressed ones or all', () => {
    const sounds = 'i dˈint ti klˈin';
    expect(lengthenI(sounds, 'never')).toBe('i dˈint ti klˈin');
    expect(lengthenI(sounds, 'stressed')).toBe('i dˈiːnt ti klˈiːn');
    expect(lengthenI(sounds, 'always')).toBe('iː dˈiːnt tiː klˈiːn');
  });
});
