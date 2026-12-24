// what the build and the tests share: the app's code is compiled into the SDK, with the parts that need a browser replaced
import { fileURLToPath } from 'node:url'

const path = (relative: string) =>
  fileURLToPath(new URL(relative, import.meta.url))

export const alias = {
  // more specific than `~`, so it wins
  '~/db/database': path('./src/database.ts'),
  '~': path('../frontend/app'),
}

export const define = {
  'import.meta.client': 'false',
  'import.meta.server': 'false',
  'import.meta.native': 'false',
  'import.meta.appEnv': '"prod"',
}
