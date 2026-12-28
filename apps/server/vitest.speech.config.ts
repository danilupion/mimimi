import base from '@slango.configs/vitest/default';
import { defineConfig, mergeConfig } from 'vitest/config';

// The real voices, which `pnpm voices:fetch` downloads (about 200 MB): loading each takes a second or so.
export default mergeConfig(
  base,
  defineConfig({ test: { include: ['tests/speech/**/*.spec.ts'], testTimeout: 30_000 } }),
);
