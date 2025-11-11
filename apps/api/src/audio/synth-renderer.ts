import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

import type { RhythmToken } from '@mimimi/core';

import type { AudioRenderRequest, AudioRenderResult, AudioRenderer } from './types.js';

const DEFAULT_SAMPLE_RATE = 24000;
const MAX_SECONDS = 30;

const appendTone = (samples: number[], durationMs: number, token: RhythmToken, sampleRate: number) => {
  const duration = Math.max(40, durationMs);
  const sampleCount = Math.max(1, Math.round((duration / 1000) * sampleRate));
  const attack = Math.max(1, Math.floor(sampleCount * 0.08));
  const release = Math.max(1, Math.floor(sampleCount * 0.12));
  const baseFrequency = 210 + (token.value?.toLowerCase().charCodeAt(0) ?? 0) % 60;

  for (let i = 0; i < sampleCount; i += 1) {
    const t = i / sampleRate;
    let envelope = 1;
    if (i < attack) {
      envelope = i / attack;
    } else if (i > sampleCount - release) {
      envelope = (sampleCount - i) / release;
    } else {
      envelope = 0.95;
    }

    const fundamental = Math.sin(2 * Math.PI * baseFrequency * t);
    const harmonic = 0.4 * Math.sin(2 * Math.PI * (baseFrequency * 2.2) * t);
    const sibilance = 0.2 * Math.sin(2 * Math.PI * (baseFrequency * 3.1) * t);
    samples.push((fundamental + harmonic + sibilance) * envelope * 0.6);
  }
};

const appendSilence = (samples: number[], durationMs: number, sampleRate: number) => {
  const duration = Math.max(30, durationMs);
  const sampleCount = Math.max(1, Math.round((duration / 1000) * sampleRate));
  for (let i = 0; i < sampleCount; i += 1) {
    samples.push(0);
  }
};

const toSamples = (tokens: RhythmToken[], sampleRate: number): number[] => {
  const samples: number[] = [];
  const baseToneMs = 120;
  const basePauseMs = 55;

  if (!tokens.length) {
    appendTone(samples, 320, { value: 'm', type: 'consonant', weight: 1, index: 0 }, sampleRate);
    appendSilence(samples, 120, sampleRate);
    appendTone(samples, 320, { value: 'i', type: 'vowel', weight: 1.2, index: 1 }, sampleRate);
    return samples;
  }

  tokens.forEach((token) => {
    if (token.type === 'pause') {
      appendSilence(samples, basePauseMs * token.weight, sampleRate);
      return;
    }

    if (token.type === 'punctuation') {
      appendSilence(samples, basePauseMs * token.weight * 1.3, sampleRate);
      return;
    }

    if (token.type === 'symbol') {
      appendTone(samples, baseToneMs * token.weight * 0.8, token, sampleRate);
      appendSilence(samples, basePauseMs * 0.5, sampleRate);
      return;
    }

    const vowelWeight = token.type === 'vowel' ? 1.25 : 1;
    appendTone(samples, baseToneMs * token.weight * vowelWeight, token, sampleRate);
    appendSilence(samples, basePauseMs * 0.35, sampleRate);
  });

  return samples;
};

const clampLength = (samples: number[], sampleRate: number): number[] => {
  const maxSamples = sampleRate * MAX_SECONDS;
  if (samples.length <= maxSamples) {
    return samples;
  }
  return samples.slice(0, maxSamples);
};

const encodeWave = (samples: number[], sampleRate: number): Buffer => {
  const audioSamples = clampLength(samples, sampleRate);
  const buffer = Buffer.alloc(44 + audioSamples.length * 2);
  const dataSize = audioSamples.length * 2;

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  audioSamples.forEach((value) => {
    const clamped = Math.max(-1, Math.min(1, value));
    buffer.writeInt16LE(Math.round(clamped * 0x7fff), offset);
    offset += 2;
  });

  return buffer;
};

export class SynthAudioRenderer implements AudioRenderer {
  constructor(private readonly options: { sampleRate?: number } = {}) {}

  async render(request: AudioRenderRequest): Promise<AudioRenderResult> {
    const sampleRate = this.options.sampleRate ?? DEFAULT_SAMPLE_RATE;
    await mkdir(dirname(request.outputPath), { recursive: true });

    const samples = toSamples(request.tokens, sampleRate);
    const buffer = encodeWave(samples, sampleRate);
    await writeFile(request.outputPath, buffer);

    const durationMs = Math.round((Math.min(samples.length, sampleRate * MAX_SECONDS) / sampleRate) * 1000);

    return {
      durationMs,
      engine: 'synth',
    };
  }
}
