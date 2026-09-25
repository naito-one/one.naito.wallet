import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: {
    // Nuxt's alias for the app directory
    alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) },
  },
  test: {
    include: ['app/**/*.test.ts'],
    environment: 'node',
    // a backstop against a hung test, not a claim about how fast the code is. the suites run in parallel forks and the post-quantum crypto in them can starve the others of the processor for seconds at a time
    testTimeout: 30000,
  },
})
