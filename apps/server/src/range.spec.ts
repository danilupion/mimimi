import { describe, expect, it } from 'vitest';

import { byteRange } from './range.js';

describe('byteRange', () => {
  it.each([
    [undefined, undefined],
    ['items=0-1', undefined],
    ['bytes=-', undefined],
    ['bytes=0-1, 5-6', undefined],
    ['bytes=0-1', { start: 0, end: 1 }],
    ['bytes=0-', { start: 0, end: 99 }],
    ['bytes=90-200', { start: 90, end: 99 }],
    ['bytes=-10', { start: 90, end: 99 }],
    ['bytes=-500', { start: 0, end: 99 }],
    ['bytes=100-', null],
    ['bytes=-0', null],
    ['bytes=5-2', null],
  ])('%j of 100 bytes: %j', (header, expected) => {
    expect(byteRange(header, 100)).toEqual(expected);
  });
});
