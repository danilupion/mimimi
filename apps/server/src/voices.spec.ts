import { describe, expect, it } from 'vitest';

import { createVoices, loadVoices } from './voices.js';

const voice = (id: string, language: string, enabled = true) => ({
  id,
  name: id,
  language,
  model: 'm',
  longI: 'never',
  enabled,
});
const catalog = (...voices: unknown[]) => ({ voices, models: { m: { credit: 'nobody' } } });

describe('the voices', () => {
  it("picks the one asked for, or the language's first enabled one", () => {
    const voices = createVoices(
      catalog(voice('off', 'es', false), voice('a', 'es'), voice('b', 'es'), voice('c', 'en')),
    );
    expect(voices.pick('es')?.id).toBe('a');
    expect(voices.pick('es', 'b')?.id).toBe('b');
    expect(voices.pick('es', 'off')).toBeUndefined();
    expect(voices.pick('es', 'c')).toBeUndefined();
  });

  it.each([
    ['a language without a voice', [voice('a', 'es')], /no voice is enabled for en/u],
    ['a repeated id', [voice('a', 'es'), voice('a', 'en')], /share an id/u],
    ['an unknown model', [{ ...voice('a', 'es'), model: 'x' }, voice('b', 'en')], /model, x/u],
    ['an unknown language', [voice('a', 'fr')], /language/u],
  ])('refuses %s', (_what, voices, error) => {
    expect(() => createVoices(catalog(...voices))).toThrow(error);
  });

  it('accepts voices.json', () => {
    expect(loadVoices().enabled.length).toBeGreaterThanOrEqual(2);
  });
});
