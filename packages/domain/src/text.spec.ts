import { describe, expect, it } from 'vitest';

import {
  countSwapped,
  isSpeakable,
  lengthOf,
  mimimiParts,
  normalizeText,
  toMimimi,
} from './text.js';

describe('toMimimi', () => {
  it.each([
    ['¡No me gusta que me hables así!', '¡Ni mi gisti qii mi hiblis isí!'],
    ["I don't want to clean my room!", "I din't wint ti cliin my riim!"],
    ['MURCIÉLAGO', 'MIRCIÍLIGI'],
    ['pingüino', 'pingiini'],
    ['El niño y la cigüeña', 'Il niñi y li cigiiñi'],
    ['àèìòù âêîôû', 'iiìii iiîii'],
    ['Cœur, Æsir, smørrebrød', 'Ciir, Isir, smirribrid'],
    ['1 + 1 = 2 😀', '1 + 1 = 2 😀'],
    ['', ''],
  ])('writes %j as %j', (text, expected) => {
    expect(toMimimi(text)).toBe(expected);
  });

  it('leaves no other vowel, and as many letters', () => {
    const text = 'Aunque Europa o Uruguay oían, ¿qué haríais? Áéíóú ÀÈÌÒÙ üö';
    expect(toMimimi(text).normalize('NFD')).not.toMatch(/[aeou]/iu);
    expect(lengthOf(toMimimi(text))).toBe(lengthOf(text));
  });
});

describe('mimimiParts', () => {
  it('marks the swapped letters only', () => {
    expect(mimimiParts('mi casa')).toEqual([
      { text: 'mi c', swapped: false },
      { text: 'i', swapped: true },
      { text: 's', swapped: false },
      { text: 'i', swapped: true },
    ]);
  });
});

describe('normalizeText', () => {
  it.each([
    ['  hola \n\n  qué\ttal ', 'hola qué tal'],
    ['que\u0301', 'qué'],
    ['a\u0000b\u202ec', 'a bc'],
    ['👩‍👩‍👧 sí', '👩‍👩‍👧 sí'],
  ])('cleans %j', (text, expected) => {
    expect(normalizeText(text)).toBe(expected);
  });
});

describe('isSpeakable', () => {
  it.each([
    ['hola', true],
    ['3', true],
    ['¿¡...!?', false],
    ['😀', false],
    ['', false],
  ])('%j: %s', (text, expected) => {
    expect(isSpeakable(text)).toBe(expected);
  });
});

describe('countSwapped', () => {
  it("counts the vowels that weren't i's already", () => {
    expect(countSwapped('Dímelo así')).toBe(3);
    expect(countSwapped('mi, my!')).toBe(0);
  });
});
