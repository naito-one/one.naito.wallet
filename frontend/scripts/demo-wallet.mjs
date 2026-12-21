// write the export file of a demo wallet, the same the app's "Create a demo wallet" generates, for testing the import or other features with realistic data
// the history runs from --start to --end, today by default. --export-at cuts the file to what the wallet held on that day; its history is the same as the file made without it, so scripts/bank-csv.py can write the following days from that file
// --income multiplies every amount earned, and --expenses below 1 makes discretionary spending less frequent. Both only change the personal wallet
// usage, from frontend/: node scripts/demo-wallet.mjs personal|business <output-file> [--start 2024-11-16] [--end 2026-11-16] [--export-at <day>] [--income 1] [--expenses 1]
// the generator is app code, so Vite loads it with the tests' config. The app's local database can't open in Node and the generator never uses it, so it is left out

import { writeFile } from 'node:fs/promises'
import { parseArgs } from 'node:util'
import { createViteServer } from 'vitest/node'

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    start: { type: 'string' },
    end: { type: 'string' },
    'export-at': { type: 'string' },
    income: { type: 'string' },
    expenses: { type: 'string' },
  },
})
const [kind, output] = positionals
if (!['personal', 'business'].includes(kind) || !output) {
  console.error(
    'usage: node scripts/demo-wallet.mjs personal|business <output-file> [--start <day>] [--end <day>] [--export-at <day>] [--income 1] [--expenses 1]',
  )
  process.exit(1)
}

const server = await createViteServer({
  configFile: 'vitest.config.ts',
  appType: 'custom',
  logLevel: 'error',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
  // app/lib/shared.ts is a symlink, whose imports resolve from frontend/
  resolve: { preserveSymlinks: true },
  plugins: [
    {
      name: 'no-local-database',
      enforce: 'pre',
      load: (id) =>
        id.endsWith('/app/db/database.ts') ? 'export {}' : undefined,
    },
  ],
})
try {
  const { DateTime } = await server.ssrLoadModule('luxon')
  const { personalWallet } = await server.ssrLoadModule(
    '/app/lib/demo/personal.ts',
  )
  const { businessWallet } = await server.ssrLoadModule(
    '/app/lib/demo/business.ts',
  )
  const day = (text) =>
    text ? DateTime.fromISO(text, { zone: 'Europe/Zurich' }) : undefined
  const options = {
    start: day(values.start),
    end: day(values.end) ?? DateTime.now(),
    exportAt: day(values['export-at']),
    income: values.income ? Number(values.income) : undefined,
    expenses: values.expenses ? Number(values.expenses) : undefined,
  }
  const file =
    kind === 'personal' ? personalWallet(options) : businessWallet(options)
  await writeFile(output, JSON.stringify(file, null, 2))

  // the balance of each account at the end, and the lowest each one reached, to check a change keeps them believable
  const { accounts, records } = file.data.contents
  const names = new Map(accounts.map((a) => [a.id, a.name]))
  const balance = new Map(accounts.map((a) => [a.name, 0]))
  const lowest = new Map(balance)
  for (const record of records) {
    const name = names.get(record.accountId)
    balance.set(name, balance.get(name) + Number(record.value))
    lowest.set(name, Math.min(lowest.get(name), balance.get(name)))
  }
  const rounded = (map) =>
    Object.fromEntries(
      [...map].map(([name, value]) => [name, Math.round(value * 100) / 100]),
    )
  console.log(
    'records',
    records.length,
    'debts',
    file.data.contents.debts.length,
    'budgets',
    file.data.contents.budgets.length,
  )
  console.log('end', rounded(balance))
  console.log('lowest', rounded(lowest))
} finally {
  await server.close()
}
