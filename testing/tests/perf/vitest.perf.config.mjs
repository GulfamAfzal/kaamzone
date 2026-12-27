// Runs only the NFR-02 timing test (base config's include would also pick up unit/integration tests).
import { defineConfig } from 'vitest/config';
import base from '../../vitest.config.mjs';
export default defineConfig({ ...base, test: { ...base.test, include: ['tests/perf/**/*.test.js'], fileParallelism: false } });
