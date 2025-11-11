export type MimimiLanguage = 'en' | 'es';

export interface LanguageMetadata {
  id: MimimiLanguage;
  label: string;
  speechLocale: string;
  preferredVoice?: string;
  treatYAsVowel: boolean;
}

export interface TransformOptions {
  language?: MimimiLanguage;
  treatYAsVowel?: boolean;
  trim?: boolean;
}

export interface TransformStats {
  replacements: number;
  originalLength: number;
  replacementRatio: number;
}

export type RhythmTokenType = 'vowel' | 'consonant' | 'pause' | 'punctuation' | 'symbol';

export interface RhythmToken {
  type: RhythmTokenType;
  value: string;
  weight: number;
  index: number;
}

export interface TransformResult {
  original: string;
  transformed: string;
  language: MimimiLanguage;
  tokens: RhythmToken[];
  stats: TransformStats;
}
