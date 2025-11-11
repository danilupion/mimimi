import { describe, expect, it, vi } from 'vitest';

import { formatDateTime, formatDuration, formatPercentage } from './format.ts';

describe('formatDuration', () => {
  it('formats milliseconds into seconds with one decimal', () => {
    expect(formatDuration(1350)).toBe('1.4s');
  });

  it('handles invalid numbers gracefully', () => {
    expect(formatDuration(Number.NaN)).toBe('0.0s');
  });
});

describe('formatPercentage', () => {
  it('renders ratios as percents', () => {
    expect(formatPercentage(0.42)).toBe('42%');
  });

  it('falls back to zero', () => {
    expect(formatPercentage(-1)).toBe('0%');
  });
});

describe('formatDateTime', () => {
  it('formats iso dates by respecting locale', () => {
    vi.setSystemTime(new Date('2024-05-01T12:00:00Z'));
    expect(formatDateTime('2024-05-01T11:00:00Z')).toBeTypeOf('string');
    vi.useRealTimers();
  });

  it('handles invalid dates', () => {
    expect(formatDateTime('not-a-date')).toBe('just now');
  });
});
