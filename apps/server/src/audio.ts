import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const KEY = /^[0-9a-f]{64}$/u;

export interface AudioFiles {
  read: (key: string) => Promise<Buffer | undefined>;
  write: (key: string, mp3: Buffer) => Promise<void>;
}

/** The MP3s, as plain files on the audio volume: <dir>/ab/abcd….mp3, named by what they say and how. */
export const createAudioFiles = (dir: string): AudioFiles => {
  const pathOf = (key: string): string => {
    if (!KEY.test(key)) {
      throw new Error('Not an audio key');
    }
    return join(dir, key.slice(0, 2), `${key}.mp3`);
  };
  return {
    read: async (key) => {
      try {
        return await readFile(pathOf(key));
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          return undefined;
        }
        throw error;
      }
    },
    write: async (key, mp3) => {
      const path = pathOf(key);
      await mkdir(dirname(path), { recursive: true });
      // In place only once whole: a reader, or a copy for the backup, never gets half a file.
      const partial = `${path}.${randomUUID()}.partial`;
      await writeFile(partial, mp3);
      await rename(partial, path);
    },
  };
};
