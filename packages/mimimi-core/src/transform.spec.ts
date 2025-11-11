import { describe, expect, it } from 'vitest';

import { analyzeRhythm, normalizeLanguage, transformPhrase } from './index.js';

describe('normalizeLanguage', () => {
  it('falls back to english for unknown', () => {
    expect(normalizeLanguage('fr')).toBe('en');
  });

  it('handles locale variants', () => {
    expect(normalizeLanguage('es-MX')).toBe('es');
  });
});

describe('transformPhrase', () => {
  it('turns english vowels into i sounds', () => {
    const result = transformPhrase('Please enter the text you want to transform');
    expect(result.transformed).toBe('Pliisi intir thi tixt yii wint ti trinsfirm');
    expect(result.stats.replacements).toBeGreaterThan(0);
  });

  it('converts spanish accented vowels', () => {
    const result = transformPhrase('¿Por qué gritas así? ¡Porque sí!', { language: 'es' });
    expect(result.transformed).toBe('¿Pir qué grítis así? ¡Pirqí sí!');
  });

  it('treats terminal y as vowel', () => {
    const result = transformPhrase('Fly my pretty butterfly', { language: 'en' });
    expect(result.transformed).toBe('Fli mi pritti bittirfliy');
  });

  it('keeps rhythm tokens in sync', () => {
    const result = transformPhrase('Mi-mi-mi... hola');
    expect(result.tokens).toHaveLength(result.original.length);
    const vowelTokens = result.tokens.filter((token) => token.type === 'vowel');
    expect(vowelTokens.length).toBeGreaterThan(0);
  });
});

describe('analyzeRhythm', () => {
  it('categorises whitespace and punctuation separately', () => {
    const tokens = analyzeRhythm('Hi!');
    expect(tokens).toEqual([
      expect.objectContaining({ type: 'consonant', value: 'H' }),
      expect.objectContaining({ type: 'vowel', value: 'i' }),
      expect.objectContaining({ type: 'punctuation', value: '!' }),
    ]);
  });
});
