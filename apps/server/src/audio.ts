import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, rename, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const KEY = /^[0-9a-f]{64}$/u;

/** There's no room for new recordings. */
export class FullError extends Error {
  constructor() {
    super('No room for new recordings');
  }
}

export interface AudioFiles {
  /** Whether they already take all the room they may. */
  full: () => Promise<boolean>;
  read: (key: string) => Promise<Buffer | undefined>;
  write: (key: string, mp3: Buffer) => Promise<void>;
}

/** The MP3s, as plain files on the audio volume: <dir>/ab/abcd….mp3, named by what they say and how. */
export const createAudioFiles = (dir: string, maxBytes = Infinity): AudioFiles => {
  const pathOf = (key: string): string => {
    if (!KEY.test(key)) {
      throw new Error('Not an audio key');
    }
    return join(dir, key.slice(0, 2), `${key}.mp3`);
  };

  // Counted once, when first asked, and then kept up by `write`: files are only ever added.
  let used: Promise<number> | undefined;
  const count = async (): Promise<number> => {
    const entries = await readdir(dir, { recursive: true, withFileTypes: true });
    const sizes = await Promise.all(
      entries
        .filter((entry) => entry.isFile())
        // One may have been renamed since: it's whole now, and too small a part to matter.
        .map(async (entry) =>
          stat(join(entry.parentPath, entry.name)).then(
            ({ size }) => size,
            () => 0,
          ),
        ),
    );
    return sizes.reduce((total, size) => total + size, 0);
  };

  return {
    full: async () => {
      used ??= count();
      try {
        return (await used) >= maxBytes;
      } catch (error) {
        used = undefined;
        throw error;
      }
    },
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
      used = used?.then((bytes) => bytes + mp3.length);
    },
  };
};
