import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    globals: false,
    environment: 'node',
    include: ['receiver/src/__tests__/**/*.test.ts'],
  },
  resolve: {
    alias: {
      'shared/': path.resolve(__dirname, './shared/'),
    },
  },
});
