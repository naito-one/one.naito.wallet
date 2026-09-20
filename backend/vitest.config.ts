import { defineConfig } from 'vitest/config'

const base = {
  globals: true,
  environment: 'node' as const,
  exclude: ['node_modules', 'encore.gen'],
}

// a suite named `*.db.test.ts` talks to Postgres, which only `encore test` provisions. `npm test` runs without it and leaves those suites out
const database = Boolean(process.env.ENCORE_RUNTIME_LIB)

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...base,
          name: 'unit',
          include: ['**/*.test.ts'],
          exclude: [...base.exclude, '**/*.db.test.ts'],
        },
      },
      ...(database
        ? [{ test: { ...base, name: 'db', include: ['**/*.db.test.ts'] } }]
        : []),
    ],
  },
})
