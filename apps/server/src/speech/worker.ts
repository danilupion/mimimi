import { parentPort, workerData } from 'node:worker_threads';

import type { Voice } from '../voices.js';
import type { Mp3 } from './mp3.js';

import { createEngine, type EngineOptions } from './engine.js';
import { TooLongError } from './limits.js';

export interface WorkerOptions extends EngineOptions {
  /** Voices to load before the first request. */
  preload: Voice[];
}

export interface Request {
  id: number;
  text: string;
  voice: Voice;
  maxSounds?: number | undefined;
}

export type Response =
  | { id: number; error: string }
  | { id: number; result: Mp3 | undefined }
  | { id: number; tooLong: true };

// Speech runs here because ONNX Runtime blocks the thread it's called from.
if (!parentPort) {
  throw new Error('Run me as a worker thread');
}
const port = parentPort;
const { preload, ...options } = workerData as WorkerOptions;
const engine = await createEngine(options);
for (const voice of preload) {
  await engine.load(voice);
}

const answer = async ({ id, text, voice, maxSounds }: Request): Promise<Response> => {
  try {
    return { id, result: await engine.speak(text, voice, maxSounds) };
  } catch (error) {
    // An error's class doesn't survive the trip between threads.
    if (error instanceof TooLongError) {
      return { id, tooLong: true };
    }
    return { id, error: error instanceof Error ? error.message : String(error) };
  }
};

port.on('message', (request: Request) => {
  void answer(request).then((response) => port.postMessage(response));
});
