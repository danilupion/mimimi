import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import baseConfig from '@slango.configs/vitest/react';
import { mergeConfig } from 'vitest/config';

const rootDir = dirname(fileURLToPath(import.meta.url));

export default mergeConfig(baseConfig, { root: rootDir });
