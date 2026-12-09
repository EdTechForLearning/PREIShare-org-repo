// Vitest config, used by `npm run test` (vitest run) locally and in CI.
// Separate from vite.config.ts on purpose: tests of plain functions do not need the
// TanStack Start, Nitro or Tailwind plugins, and Vitest prefers this file when both exist.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
