import { beforeAll, describe, expect, it } from 'vitest';

import { createPhonemizer, type Phonemizer } from './phonemes.js';
import { toMimimiSounds } from './vowels.js';

let phonemize: Phonemizer;
beforeAll(async () => {
  phonemize = await createPhonemizer();
});

describe('the phonemizer', () => {
  it('reads Spanish and English, with stress and punctuation', () => {
    expect(phonemize('¡No me gusta que me hables así!', 'es')).toBe(
      'nˈo me ɣˈusta ke me ˈaβles asˈi!',
    );
    expect(phonemize("I don't want to clean my room", 'en')).toBe(
      'aɪ dˈoʊnt wˈɔnt tə klˈiːn maɪ ɹˈuːm.',
    );
    expect(phonemize('Sí, claro... ¿y qué?', 'es')).toBe('sˈi, klˈaɾo. i kˈe?');
  });

  it('keeps numbers whole', () => {
    expect(phonemize('Son 3,50 euros', 'es')).toMatch(/^sˈon tɾˈes komˌa/u);
  });

  it('says nothing for emoji, or for marks alone', () => {
    expect(phonemize('hola 😀👩‍👩‍👧🇪🇸', 'es')).toBe('ˈola.');
    expect(phonemize('¿¡...!? 😀', 'es')).toBe('');
  });

  it('drops the marks around words from another language', () => {
    expect(phonemize('el weekend', 'es')).not.toMatch(/[()]/u);
  });
});

// The promise of the whole thing: whatever is typed, no vowel but i is ever said.
describe('the spoken mimimi', () => {
  it.each([
    [
      'es',
      'Aunque el murciélago huía de Europa hacia Uruguay, oíais aullidos: ¡qué güey, qué agobio, qué show!',
    ],
    ['es', 'El guion del weekend con Shakespeare, un croissant y 27 yogures a las 8:45'],
    [
      'en',
      'The quick brown fox jumps over the lazy dog while our beautiful bourgeois neighbours enjoy sour beer',
    ],
    ['en', 'Résumé, rhythm, bottle, button, fire, power, choir, idea, naïve, coup, 1984 and 3.14'],
  ] as const)('%s: %s', (language, text) => {
    const sounds = toMimimiSounds(phonemize(text, language), language);
    expect(sounds).not.toMatch(/[aæɐɑɒɔəɚɛɜɝɤeɨɪoøœɵuʉʊɯʌyʏᵻ]/u);
    expect(sounds).toMatch(/i/u);
  });
});
