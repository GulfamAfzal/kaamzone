import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

// Tests live in testing/tests/; the code under test is in ../lib and ../app.
export default defineConfig({
  // Same `@/` alias as the app's jsconfig.json ("@/*": ["./*"]).
  resolve: { alias: { '@': fileURLToPath(new URL('..', import.meta.url)) } },
  test: {
    include: ['tests/unit/**/*.test.{js,mjs}', 'tests/integration/**/*.test.{js,mjs}'],
    environment: 'node',
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      allowExternal: true,
      include: ['../lib/**/*.js', '../app/**/*.js', '../auth*.js', '../proxy.js'],
      reporter: ['text', 'html'],
      reportsDirectory: './coverage',
    },
  },
});
