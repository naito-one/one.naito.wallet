import { defineConfig } from 'vitest/config'

const base = {
  globals: true,
  environment: 'node' as const,
  exclude: ['node_modules', 'encore.gen'],
}

// `*.db.test.ts` suites need Postgres, and only `encore test` provides it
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
        ? [
            {
              test: {
                ...base,
                name: 'db',
                include: ['**/*.db.test.ts'],
                setupFiles: ['./vitest.setup.ts'],
              },
            },
          ]
        : []),
    ],
  },
})
