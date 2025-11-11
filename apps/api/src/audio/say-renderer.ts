import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import { promisify } from 'node:util';

import say from 'say';

import type { AudioRenderRequest, AudioRenderResult, AudioRenderer } from './types.js';
import { estimateDuration } from './helpers.js';

const exportSpeech = promisify(
  (text: string, voice: string | null, speed: number, filePath: string, callback: (error?: Error | null) => void) =>
    say.export(text, voice, speed, filePath, callback),
);

export class SayAudioRenderer implements AudioRenderer {
  constructor(private readonly options: { speed?: number } = {}) {}

  async render(request: AudioRenderRequest): Promise<AudioRenderResult> {
    await mkdir(dirname(request.outputPath), { recursive: true });
    const speed = this.options.speed ?? 1;
    const voice = request.voice ?? null;
    await exportSpeech(request.text, voice, speed, request.outputPath);

    return {
      durationMs: estimateDuration(request.tokens),
      engine: 'say',
    };
  }
}
