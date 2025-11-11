import type { MimimiLanguage, RhythmToken } from '@mimimi/core';

export type AudioEngine = 'say' | 'synth';

export interface AudioRenderRequest {
  text: string;
  language: MimimiLanguage;
  voice?: string;
  tokens: RhythmToken[];
  outputPath: string;
}

export interface AudioRenderResult {
  durationMs: number;
  engine: AudioEngine;
}

export interface AudioRenderer {
  render(request: AudioRenderRequest): Promise<AudioRenderResult>;
}
