import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { defineNuxtModule } from 'nuxt/kit'
import { DATA_DIR_TARBALL, INITDB_PARAMS } from '../app/db/name'

/**
 * Create a new database with the installed PGlite. Returns its data directory as a gzipped tarball for `loadDataDir`
 */
export async function dataDirTarball(): Promise<Blob> {
  const pg = new PGlite({ initDbStartParams: INITDB_PARAMS })
  // `dumpDataDir` on an instance still starting never returns
  await pg.waitReady
  const tarball = await pg.dumpDataDir('gzip')
  await pg.close()
  return tarball
}

/**
 * Serve the tarball of a new database in the files the native apps bundle, and from the dev server for the live apps. The web keeps running `initdb`, which costs less than downloading the tarball on a slow connection
 */
export default defineNuxtModule({
  meta: { name: 'pgliteData' },
  setup(_options, nuxt) {
    if (!process.env.NATIVE) {
      return
    }
    // not in the build directory: Nuxt empties it after this hook
    const dir = join(nuxt.options.rootDir, 'node_modules/.cache/pgliteData')
    nuxt.hook('nitro:config', async (config) => {
      const tarball = await dataDirTarball()
      await mkdir(dir, { recursive: true })
      await writeFile(
        join(dir, DATA_DIR_TARBALL),
        Buffer.from(await tarball.arrayBuffer()),
      )
      config.publicAssets = [...(config.publicAssets ?? []), { dir }]
    })
  },
})
