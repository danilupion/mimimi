import type { RhythmToken } from '@mimimi/core';

const SPEECH_UNIT_MS = 110;
const PAUSE_UNIT_MS = 65;

export const estimateDuration = (tokens: RhythmToken[]): number => {
  if (tokens.length === 0) {
    return 400;
  }

  return Math.round(
    tokens.reduce((acc, token) => {
      if (token.type === 'pause' || token.type === 'punctuation') {
        return acc + PAUSE_UNIT_MS * token.weight;
      }
      return acc + SPEECH_UNIT_MS * token.weight;
    }, 0),
  );
};
