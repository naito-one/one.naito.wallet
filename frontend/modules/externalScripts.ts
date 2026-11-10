import { createHash } from 'node:crypto'
import { glob, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineNuxtModule } from 'nuxt/kit'

const SCRIPT = /<script([^>]*)>([\s\S]*?)<\/script>/g

/**
 * Script types the browser runs. Any other type, such as `application/json`, is a data block
 */
const EXECUTABLE = new Set(['', 'text/javascript', 'module'])

function typeOf(attributes: string) {
  const value = attributes.match(
    /(?:^|\s)type\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/i,
  )
  return (value?.[1] ?? value?.[2] ?? value?.[3] ?? '').trim().toLowerCase()
}

/**
 * Move each inline script of the generated pages into a file under `assetsDir`, named after a hash of its content
 *
 * The Content-Security-Policy's `script-src 'self'` allows those files. Throws on an inline import map, since it can't load from a file
 */
export async function externalizeScripts(publicDir: string, assetsDir: string) {
  for await (const page of glob('**/*.html', { cwd: publicDir })) {
    const path = join(publicDir, page)
    const html = await readFile(path, 'utf8')
    const files = new Map<string, string>()

    const externalized = html.replace(
      SCRIPT,
      (tag, attributes: string, content: string) => {
        const type = typeOf(attributes)
        if (type === 'importmap' && content.trim()) {
          throw new Error(
            `${page} has an inline import map, which the Content-Security-Policy blocks`,
          )
        }
        if (!content.trim() || !EXECUTABLE.has(type)) return tag

        const src = `${assetsDir}inline.${createHash('sha256').update(content).digest('hex').slice(0, 16)}.js`
        files.set(src, content)
        return `<script${attributes} src="${src}"></script>`
      },
    )

    for (const [src, content] of files) {
      await writeFile(join(publicDir, src), content)
    }
    await writeFile(path, externalized)
  }
}

export default defineNuxtModule({
  meta: { name: 'externalScripts' },
  setup(_options, nuxt) {
    // Nitro writes the prerendered pages first and copies `_nuxt/` afterwards. Nuxt calls this hook once both are in the output
    nuxt.hook('nitro:build:public-assets', (nitro) =>
      externalizeScripts(
        nitro.options.output.publicDir,
        nuxt.options.app.buildAssetsDir,
      ),
    )
  },
})
