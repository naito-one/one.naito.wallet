import fs from 'node:fs/promises'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { dbFolder } from '../../../drizzle.config'

const file = `${dbFolder}/migrations/export.json`

await fs.writeFile(
  file,
  JSON.stringify(
    readMigrationFiles({
      migrationsFolder: `${dbFolder}/migrations`,
    }),
    null,
    0,
  ),
  {
    flag: 'w',
  },
)
