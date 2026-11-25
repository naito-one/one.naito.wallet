import { createHash } from 'node:crypto'
import { glob, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'

/**
 * Files we don't precache, since the app doesn't need them offline
 */
const NOT_PRECACHED = [
  'sw.js',
  'robots.txt',
  'sitemap.xml',
  '__sitemap__/**',
  // Nuxt reads it to learn about a newer build. A cached copy would always describe the running build
  '_nuxt/builds/latest.json',
]

/**
 * Write the service worker into `publicDir`. We prepend the SHA-256 of every file it precaches to `./sw.js`
 *
 * The hashes change `sw.js` whenever any file changes. That is how browsers notice a new version
 */
export async function writeServiceWorker(publicDir: string) {
  const precache: Record<string, string> = {}
  for await (const file of glob('**/*', {
    cwd: publicDir,
    exclude: NOT_PRECACHED,
    withFileTypes: true,
  })) {
    if (!file.isFile()) continue
    const path = join(file.parentPath, file.name)
    precache[`/${path.slice(publicDir.length + 1)}`] = createHash('sha256')
      .update(await readFile(path))
      .digest('hex')
  }
  const sorted = Object.fromEntries(Object.entries(precache).sort())
  const version = createHash('sha256')
    .update(JSON.stringify(sorted))
    .digest('hex')
    .slice(0, 16)
  const worker = await readFile(new URL('./sw.js', import.meta.url), 'utf8')
  await writeFile(
    join(publicDir, 'sw.js'),
    `const VERSION = '${version}'\nconst PRECACHE = ${JSON.stringify(sorted)}\n${worker}`,
  )
}

export default defineNuxtModule({
  meta: { name: 'serviceWorker' },
  setup(_options, nuxt) {
    if (nuxt.options.dev) return
    // externalScripts rewrites the pages in `nitro:build:public-assets`. `compiled` runs after it, so we hash the pages the server sends
    nuxt.hook('nitro:init', (nitro) => {
      nitro.hooks.hook('compiled', () =>
        writeServiceWorker(nitro.options.output.publicDir),
      )
    })
  },
})
