// A stand-in for worker.js, for synthesizer.spec.ts: it says the text back, or misbehaves when told to.
import { parentPort } from 'node:worker_threads';

parentPort.on('message', ({ id, text }) => {
  if (text === 'crash') {
    throw new Error('crashed');
  }
  if (text === 'fail') {
    parentPort.postMessage({ id, error: 'failed' });
  } else if (text === 'long') {
    parentPort.postMessage({ id, tooLong: true });
  } else if (text !== 'hang') {
    parentPort.postMessage({ id, result: { mp3: Buffer.from(text), durationMs: 1 } });
  }
});
