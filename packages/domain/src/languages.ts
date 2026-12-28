export const LANGUAGES = ['es', 'en'] as const;

export type Language = (typeof LANGUAGES)[number];

export const isLanguage = (value: unknown): value is Language =>
  LANGUAGES.includes(value as Language);

/** The first language someone prefers, of those there are. `tags` are BCP 47, in order: es-ES, en. */
export const preferredLanguage = (tags: readonly string[]): Language | undefined =>
  tags.map((tag) => tag.trim().split('-')[0]?.toLowerCase()).find(isLanguage);
