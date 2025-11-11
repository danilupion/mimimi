import { mkdirSync } from 'node:fs';

export const ensureDir = (dir: string) => {
  mkdirSync(dir, { recursive: true });
  return dir;
};
