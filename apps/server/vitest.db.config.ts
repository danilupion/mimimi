import base from '@slango.configs/vitest/default';
import { defineConfig, mergeConfig } from 'vitest/config';

// Database tests: rebuild mimimi_test from the migrations once, then run serially against it, as mimimi_app.
export default mergeConfig(
  base,
  defineConfig({
    test: {
      include: ['tests/db/**/*.spec.ts'],
      globalSetup: ['./tests/global-setup.ts'],
      fileParallelism: false,
    },
  }),
);
