import { mkdtemp, rm } from 'node:fs/promises';
import path from 'node:path';
import { tmpdir } from 'node:os';

import { describe, expect, it } from 'vitest';

import type { AudioRenderRequest, AudioRenderResult, AudioRenderer } from '../audio/types.js';
import { ValidationError } from '../errors.js';
import { createDatabase } from '../storage/database.js';
import { MimimiRepository } from '../storage/mimimi-repository.js';
import { MimimiService } from './mimimi-service.js';

class MockAudioRenderer implements AudioRenderer {
  public lastRequest?: AudioRenderRequest;

  async render(request: AudioRenderRequest): Promise<AudioRenderResult> {
    this.lastRequest = request;
    return { durationMs: 480, engine: 'synth' };
  }
}

const createService = async () => {
  const root = await mkdtemp(path.join(tmpdir(), 'mimimi-test-'));
  const audioDir = path.join(root, 'audio');
  const db = createDatabase(path.join(root, 'db.sqlite'));
  const repository = new MimimiRepository(db);
  const audioRenderer = new MockAudioRenderer();

  const service = new MimimiService({ repository, audioRenderer, audioDir });

  return {
    service,
    audioRenderer,
    cleanup: async () => {
      db.close();
      await rm(root, { recursive: true, force: true });
    },
  };
};

describe('MimimiService', () => {
  it('creates a shortcode and stores the transformed text', async () => {
    const { service, audioRenderer, cleanup } = await createService();

    const entry = await service.createEntry({ text: 'Hola mundo', language: 'es' });

    expect(entry.shortCode).toHaveLength(6);
    expect(entry.transformedText).toContain('mindi');
    expect(audioRenderer.lastRequest?.text).toBe(entry.transformedText);

    await cleanup();
  });

  it('rejects empty phrases', async () => {
    const { service, cleanup } = await createService();

    await expect(service.createEntry({ text: '   ' })).rejects.toBeInstanceOf(ValidationError);

    await cleanup();
  });
});
