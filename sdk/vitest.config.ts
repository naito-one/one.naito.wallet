import { Duration } from 'luxon'
import { defineConfig } from 'vitest/config'
import { alias, define } from './config.ts'

export default defineConfig({
  define,
  resolve: {
    alias,
    // the app's files would otherwise load the frontend's copies, and two copies of vue don't share reactivity
    dedupe: ['vue', 'drizzle-orm', '@electric-sql/pglite'],
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
    // a backstop against a hung test, like the frontend's
    testTimeout: Duration.fromObject({ seconds: 30 }).toMillis(),
    hookTimeout: Duration.fromObject({ seconds: 30 }).toMillis(),
  },
})
