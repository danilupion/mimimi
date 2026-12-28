import { describe, expect, it } from 'vitest';

import { preferredLanguage } from './languages.js';

describe('preferredLanguage', () => {
  it.each([
    [['es-ES', 'en'], 'es'],
    // Spanish is there, but second.
    [['en-US', 'es'], 'en'],
    [['ca', 'ES-419', 'en'], 'es'],
    [['fr', 'de-DE'], undefined],
    // Estonian is not Spanish.
    [['est', 'en'], 'en'],
    [[], undefined],
  ])('%j: %s', (tags, language) => {
    expect(preferredLanguage(tags)).toBe(language);
  });
});
