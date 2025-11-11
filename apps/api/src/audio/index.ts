import { SayAudioRenderer } from './say-renderer.js';
import { SynthAudioRenderer } from './synth-renderer.js';
import type { AudioEngine, AudioRenderer, AudioRenderRequest, AudioRenderResult } from './types.js';

const withFallback = (primary: AudioRenderer, secondary: AudioRenderer): AudioRenderer => ({
  async render(request: AudioRenderRequest): Promise<AudioRenderResult> {
    try {
      return await primary.render(request);
    } catch (error) {
      console.warn('Primary audio renderer failed, falling back to synth renderer', error);
      return secondary.render(request);
    }
  },
});

export const createAudioRenderer = (engine: AudioEngine): AudioRenderer => {
  if (engine === 'say') {
    return withFallback(new SayAudioRenderer(), new SynthAudioRenderer());
  }

  return new SynthAudioRenderer();
};

export type { AudioEngine, AudioRenderer, AudioRenderRequest, AudioRenderResult } from './types.js';
