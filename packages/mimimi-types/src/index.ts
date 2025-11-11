import type { MimimiLanguage, TransformStats } from '@mimimi/core';

export interface CreateMimimiRequest {
  text: string;
  language?: MimimiLanguage;
}

export interface MimimiEntryResponse {
  id: string;
  shortCode: string;
  language: MimimiLanguage;
  originalText: string;
  mimimiText: string;
  stats: TransformStats;
  durationMs: number;
  createdAt: string;
  audioUrl: string;
  shareUrl: string;
}
