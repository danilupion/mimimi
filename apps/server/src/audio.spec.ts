import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createAudioFiles } from './audio.js';

const key = (digit: string): string => digit.repeat(64);

let dir: string;
beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'mimimi-audio-'));
});
afterEach(async () => {
  await rm(dir, { recursive: true });
});

describe('the audio files', () => {
  it('are full once they take all the room they may, counting those from before', async () => {
    const files = createAudioFiles(dir, 10);
    expect(await files.full()).toBe(false);
    await files.write(key('a'), Buffer.alloc(6));
    expect(await files.full()).toBe(false);
    await files.write(key('b'), Buffer.alloc(4));
    expect(await files.full()).toBe(true);
    expect(await createAudioFiles(dir, 10).full()).toBe(true);
    expect(await createAudioFiles(dir, 11).full()).toBe(false);
  });
});
