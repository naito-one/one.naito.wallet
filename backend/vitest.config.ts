import { defineConfig } from 'vitest/config'

const base = {
  globals: true,
  environment: 'node' as const,
  exclude: ['node_modules', 'encore.gen'],
}

// `*.db.test.ts` suites need Postgres, and only `encore test` provides it
const database = Boolean(process.env.ENCORE_RUNTIME_LIB)

// these suites test code that works on every row of a table, such as the cleanup or the renewal scheduler
// that code would also act on the fixtures of other suites. So each of these suites runs alone, after the others
const sweeping = [
  'cleanup/cleanup.db.test.ts',
  'deposits/deposits.db.test.ts',
  'deposits/btcpay.db.test.ts',
]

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
                exclude: [...base.exclude, ...sweeping],
                setupFiles: ['./vitest.setup.ts'],
              },
            },
            ...sweeping.map((file, index) => ({
              test: {
                ...base,
                name: file,
                include: [file],
                setupFiles: ['./vitest.setup.ts'],
                sequence: { groupOrder: index + 1 },
              },
            })),
          ]
        : []),
    ],
  },
})
