import { createMp3Encoder } from 'wasm-media-encoders';

import type { Sound } from './piper.js';

const PEAK = 0.9;
/** Players and Bluetooth speakers swallow the first instant of a sound. */
const LEAD_SECONDS = 0.12;
const TAIL_SECONDS = 0.2;

/** Every sound at the same peak level, with a little silence around it. */
const master = ({ samples, sampleRate }: Sound): Float32Array => {
  let peak = 0;
  for (const sample of samples) {
    peak = Math.max(peak, Math.abs(sample));
  }
  const gain = peak > 0 ? PEAK / peak : 1;
  const lead = Math.round(LEAD_SECONDS * sampleRate);
  const mastered = new Float32Array(lead + samples.length + Math.round(TAIL_SECONDS * sampleRate));
  for (const [index, sample] of samples.entries()) {
    mastered[lead + index] = sample * gain;
  }
  return mastered;
};

export interface Mp3 {
  mp3: Buffer;
  durationMs: number;
}

/** Mono, 64 kbps: about 8 KB a second. */
export const toMp3 = async (sound: Sound): Promise<Mp3> => {
  const samples = master(sound);
  const encoder = await createMp3Encoder();
  encoder.configure({ sampleRate: sound.sampleRate, channels: 1, bitrate: 64 });
  // Each call returns a view of the encoder's memory, which the next one overwrites: copied before going on.
  const body = Buffer.from(encoder.encode([samples]));
  const end = Buffer.from(encoder.finalize());
  return {
    mp3: Buffer.concat([body, end]),
    durationMs: Math.round((samples.length / sound.sampleRate) * 1000),
  };
};
