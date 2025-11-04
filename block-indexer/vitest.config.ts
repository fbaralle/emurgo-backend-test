// block-indexer/vitest.config.ts
import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    environment: 'node',
    include: ['**/*.e2e.spec.ts', 'tests/**/*.e2e.spec.ts'],
    pool: 'forks', // more stable for Node APIs than "vm"
    testTimeout: 30000,
    hookTimeout: 30000,
    // good diagnostics while stabilizing:
    logHeapUsage: true,
  },
  resolve: {
    // optional if you use "src/*" imports and tsconfigPaths plugin isn’t enough
    alias: {
      // 'src': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
