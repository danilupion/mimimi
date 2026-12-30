import { Worker } from 'node:worker_threads';

import type { Voice } from '../voices.js';
import type { Mp3 } from './mp3.js';
import type { Request, Response, WorkerOptions } from './worker.js';

import { TooLongError } from './limits.js';

export interface Synthesizer {
  /** Nothing when the text has nothing to say; a TooLongError when it's more than `maxSounds` phonemes. */
  speak: (text: string, voice: Voice, maxSounds?: number) => Promise<Mp3 | undefined>;
  close: () => Promise<void>;
}

/** Too many texts are waiting for their turn. */
export class BusyError extends Error {
  constructor() {
    super('Too many texts are waiting to be spoken');
  }
}

const TIMEOUT_MS = 60_000;

interface Job {
  request: Request;
  resolve: (result: Mp3 | undefined) => void;
  reject: (error: Error) => void;
}

const outcomeOf = (response: Response): Error | Mp3 | undefined => {
  if ('tooLong' in response) {
    return new TooLongError();
  }
  return 'error' in response ? new Error(response.error) : response.result;
};

/** The engine in its own thread, one text at a time. If the thread dies or hangs, the next text gets a new one. */
export const createSynthesizer = (
  options: WorkerOptions,
  { maxWaiting = 12, timeoutMs = TIMEOUT_MS, script = new URL('worker.js', import.meta.url) } = {},
): Synthesizer => {
  // ONNX Runtime reports to Microsoft unless told not to before it starts. Here, not in the thread that loads it: a
  // thread's process.env is a copy, which native code doesn't see.
  process.env.ORT_DISABLE_TELEMETRY = '1';

  const waiting: Job[] = [];
  let current: { job: Job; timer: NodeJS.Timeout } | undefined;
  let worker: undefined | Worker;
  let nextId = 0;
  let closed = false;

  const start = (): Worker => {
    const started = new Worker(script, { workerData: options });
    // The server's other handles keep the process alive, not this one.
    started.unref();
    started.on('message', (response: Response) => {
      if (worker === started && current?.job.request.id === response.id) {
        settle(outcomeOf(response));
      }
    });
    const lost = (error: Error): void => {
      if (worker === started) {
        worker = undefined;
        settle(error);
      }
    };
    started.on('error', (error) => lost(error instanceof Error ? error : new Error(String(error))));
    started.on('exit', (code) => lost(new Error(`The speech thread stopped (${code})`)));
    return started;
  };

  const next = (): void => {
    if (current || closed) {
      return;
    }
    const job = waiting.shift();
    if (!job) {
      return;
    }
    const timer = setTimeout(() => {
      const hung = worker;
      worker = undefined;
      void hung?.terminate();
      settle(new Error(`No speech after ${timeoutMs} ms`));
    }, timeoutMs);
    current = { job, timer };
    worker ??= start();
    worker.postMessage(job.request);
  };

  const settle = (outcome: Error | Mp3 | undefined): void => {
    if (current) {
      const { job, timer } = current;
      clearTimeout(timer);
      current = undefined;
      if (outcome instanceof Error) {
        job.reject(outcome);
      } else {
        job.resolve(outcome && { ...outcome, mp3: Buffer.from(outcome.mp3) });
      }
    }
    next();
  };

  worker = start();

  return {
    speak: async (text, voice, maxSounds) =>
      new Promise((resolve, reject) => {
        if (waiting.length >= maxWaiting) {
          reject(new BusyError());
          return;
        }
        nextId += 1;
        waiting.push({ request: { id: nextId, text, voice, maxSounds }, resolve, reject });
        next();
      }),
    close: async () => {
      closed = true;
      const closing = new Error('The server is stopping');
      for (const job of waiting.splice(0)) {
        job.reject(closing);
      }
      const running = worker;
      worker = undefined;
      settle(closing);
      await running?.terminate();
    },
  };
};
