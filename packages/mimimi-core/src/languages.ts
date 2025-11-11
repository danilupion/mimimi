import type { LanguageMetadata, MimimiLanguage } from './types.js';

export const DEFAULT_LANGUAGE: MimimiLanguage = 'en';

export const SUPPORTED_LANGUAGES: Record<MimimiLanguage, LanguageMetadata> = {
  en: {
    id: 'en',
    label: 'English',
    speechLocale: 'en-US',
    preferredVoice: 'Samantha',
    treatYAsVowel: true,
  },
  es: {
    id: 'es',
    label: 'Español',
    speechLocale: 'es-ES',
    preferredVoice: 'Monica',
    treatYAsVowel: true,
  },
};

export const LANGUAGE_LIST = Object.values(SUPPORTED_LANGUAGES);

export const isLanguage = (value: unknown): value is MimimiLanguage =>
  typeof value === 'string' && value in SUPPORTED_LANGUAGES;

export const normalizeLanguage = (
  value?: string | null,
  fallback: MimimiLanguage = DEFAULT_LANGUAGE,
): MimimiLanguage => {
  if (!value) {
    return fallback;
  }

  const lowered = value.toLowerCase();
  if (isLanguage(lowered)) {
    return lowered;
  }

  if (lowered.startsWith('es')) {
    return 'es';
  }
  if (lowered.startsWith('en')) {
    return 'en';
  }

  return fallback;
};
