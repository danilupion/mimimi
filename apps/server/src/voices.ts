import { isLanguage, type Language, LANGUAGES } from '@mimimi/domain/languages';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const voiceSchema = z.object({
  /** Stored with every creation: never reuse one for another voice. */
  id: z.string().regex(/^[a-z0-9-]{1,40}$/u),
  /** What the page calls it. */
  name: z.string().min(1).max(20),
  language: z.custom<Language>(isLanguage),
  model: z.string(),
  /** For models with several speakers. */
  speaker: z.number().int().nonnegative().optional(),
  /**
   * Which i's are long (iː). A Spanish i is short, but English models have mostly heard long ones, and some say an i
   * more clearly that way.
   */
  longI: z.enum(['never', 'stressed', 'always']),
  enabled: z.boolean(),
});

export type Voice = z.infer<typeof voiceSchema>;

const catalogSchema = z.object({
  voices: z.array(voiceSchema),
  models: z.record(z.string(), z.object({ credit: z.string() })),
});

export interface Voices {
  enabled: readonly Voice[];
  /** The one asked for, if it's enabled and speaks the language; without one, the language's default. */
  pick: (language: Language, id?: string) => Voice | undefined;
}

/** The first enabled voice of each language is its default. */
export const createVoices = (catalog: unknown): Voices => {
  const { voices, models } = catalogSchema.parse(catalog);
  const enabled = voices.filter((voice) => voice.enabled);
  for (const { id, model } of enabled) {
    if (!models[model]) {
      throw new Error(`voices.json: ${id}'s model, ${model}, is not among its models`);
    }
  }
  if (new Set(voices.map((voice) => voice.id)).size !== voices.length) {
    throw new Error('voices.json: two voices share an id');
  }
  for (const language of LANGUAGES) {
    if (!enabled.some((voice) => voice.language === language)) {
      throw new Error(`voices.json: no voice is enabled for ${language}`);
    }
  }
  return {
    enabled,
    pick: (language, id) =>
      enabled.find((voice) => voice.language === language && (id === undefined || voice.id === id)),
  };
};

export const loadVoices = (): Voices =>
  createVoices(
    JSON.parse(readFileSync(fileURLToPath(new URL('../voices.json', import.meta.url)), 'utf8')),
  );
