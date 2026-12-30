import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { InferenceSession, Tensor } from 'onnxruntime-node';
import { z } from 'zod';

const configSchema = z.object({
  audio: z.object({ sample_rate: z.number().int().positive() }),
  inference: z.object({ noise_scale: z.number(), length_scale: z.number(), noise_w: z.number() }),
  num_speakers: z.number().int().positive(),
  phoneme_id_map: z.record(z.string(), z.array(z.number().int())),
});

export interface Sound {
  samples: Float32Array;
  sampleRate: number;
}

export type Piper = (sounds: string, speaker?: number) => Promise<Sound>;

const longs = (values: number[], dims: number[]) =>
  new Tensor('int64', BigInt64Array.from(values, BigInt), dims);

/** A Piper model: IPA in, sound out. */
export const loadPiper = async (dir: string, model: string, threads: number): Promise<Piper> => {
  const path = join(dir, `${model}.onnx`);
  const config = configSchema.parse(JSON.parse(await readFile(`${path}.json`, 'utf8')));
  const session = await InferenceSession.create(path, {
    intraOpNumThreads: threads,
    interOpNumThreads: 1,
    // Both keep the memory of the longest text ever said, for each model: hundreds of megabytes, for no speed.
    enableCpuMemArena: false,
    enableMemPattern: false,
  });
  const ids = config.phoneme_id_map;
  const id = (symbol: string): number[] => ids[symbol] ?? [];

  return async (sounds, speaker = 0) => {
    // Piper's format: start, then every symbol followed by a pad, then end. Symbols a model doesn't know are skipped.
    const input = [
      ...id('^'),
      ...id('_'),
      ...Array.from(sounds.normalize('NFD')).flatMap((symbol) =>
        ids[symbol] ? [...id(symbol), ...id('_')] : [],
      ),
      ...id('$'),
    ];
    const { noise_scale: noise, length_scale: length, noise_w: rhythm } = config.inference;
    const output = await session.run({
      input: longs(input, [1, input.length]),
      input_lengths: longs([input.length], [1]),
      scales: new Tensor('float32', Float32Array.of(noise, length, rhythm), [3]),
      ...(config.num_speakers > 1 && { sid: longs([speaker], [1]) }),
    });
    const samples = output[session.outputNames[0] ?? 'output']?.data;
    if (!(samples instanceof Float32Array) || samples.length === 0) {
      throw new Error(`${model} made no sound`);
    }
    return { samples, sampleRate: config.audio.sample_rate };
  };
};
