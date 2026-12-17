import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { Duration } from 'luxon'

export default defineConfig({
  define: {
    // the tests run the app's browser code
    'import.meta.client': true,
    'import.meta.server': false,
    // undefined like on the web, unless a test stubs the global to run the code of the apps
    'import.meta.native': 'globalThis.nativeBuild',
  },
  resolve: {
    // Nuxt's alias for the app directory
    alias: { '~': fileURLToPath(new URL('./app', import.meta.url)) },
  },
  test: {
    include: ['app/**/*.test.ts', 'modules/**/*.test.ts'],
    environment: 'node',
    // a backstop against a hung test or hook, not a claim about how fast the code is. the suites run in parallel forks and the post-quantum crypto in them can starve the others of the processor for seconds at a time, and a hook that boots two PGlite instances takes the brunt of it
    testTimeout: Duration.fromObject({ seconds: 30 }).toMillis(),
    hookTimeout: Duration.fromObject({ seconds: 30 }).toMillis(),
  },
})
