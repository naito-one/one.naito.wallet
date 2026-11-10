import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { getIcons } from '@iconify/utils'
import type { IconifyJSON } from '@iconify/types'
import { addTemplate, defineNuxtModule } from 'nuxt/kit'

// icons a category can take, served from JSON files we fetch on demand instead of the Iconify API
// each collection keeps one variant per icon
// every SHARD_SIZE names in display order share one file, so scrolling the picker loads neighbouring files

const SHARD_SIZE = 200

const require = createRequire(import.meta.url)

function readCollection(prefix: string) {
  const dir = join(
    require.resolve(`@iconify-json/${prefix}/package.json`),
    '..',
  )
  const read = (file: string) =>
    JSON.parse(readFileSync(join(dir, file), 'utf8'))
  return {
    icons: read('icons.json') as IconifyJSON,
    metadata: read('metadata.json') as {
      categories?: Record<string, string[]>
    },
  }
}

/**
 * Pick one variant of each icon in `names`: the first of `styles` that the collection draws. Returns them in the order of `names`, followed by `kept`
 *
 * Aliases are never picked. Most of them only stand in for a style the icon doesn't come in, such as `grocery-rounded` drawing `grocery`
 */
function pickVariants(
  set: IconifyJSON,
  names: string[],
  styles: string[],
  kept: string[] = [],
) {
  const suffix = new RegExp(`(${styles.filter(Boolean).join('|')})$`)
  const bases = new Set<string>()
  const picked = new Set<string>()
  for (const name of names) {
    const base = name.replace(suffix, '')
    if (bases.has(base)) {
      continue
    }
    bases.add(base)
    const variant = styles
      .map((style) => base + style)
      .find((one) => set.icons[one])
    if (variant) {
      picked.add(variant)
    }
  }
  return [...picked, ...kept.filter((name) => !picked.has(name))]
}

const collections: Record<string, () => { set: IconifyJSON; names: string[] }> =
  {
    'material-symbols': () => {
      const { icons, metadata } = readCollection('material-symbols')
      // categories group related icons together. Uncategorised icons come last
      const ordered = [
        ...Object.values(metadata.categories ?? {}).flat(),
        ...Object.keys(icons.icons),
      ]
      return {
        set: icons,
        names: pickVariants(icons, ordered, [
          '-outline-rounded',
          '-rounded',
          '-outline',
          '',
          '-outline-sharp',
          '-sharp',
        ]),
      }
    },
    tabler: () => {
      const { icons } = readCollection('tabler')
      return {
        set: icons,
        names: pickVariants(icons, Object.keys(icons.icons), ['', '-filled']),
      }
    },
  }

export default defineNuxtModule({
  meta: { name: 'category-icons' },
  setup(_, nuxt) {
    const dir = 'category-icons'
    const root = join(nuxt.options.buildDir, dir)
    nuxt.options.alias['#category-icons'] = root

    // JSON files to write, as real files rather than templates, because Vite reads a `?url` import from disk
    const files = new Map<string, unknown>()
    // the CLI clears the build directory after module setup, so we write the files later
    nuxt.hook('build:before', () => {
      for (const [path, data] of files) {
        mkdirSync(dirname(path), { recursive: true })
        writeFileSync(path, JSON.stringify(data))
      }
    })
    const imports: string[] = []
    /**
     * Queue `data` to be written to `file`. Returns the name of the variable holding the file's URL in shards.js
     */
    function emit(file: string, data: unknown) {
      const path = join(root, file)
      files.set(path, data)
      const name = `url${imports.length}`
      imports.push(`import ${name} from ${JSON.stringify(`${path}?url`)}`)
      return name
    }

    const index: Record<string, string[]> = {}
    const entries: string[] = []
    for (const [prefix, collect] of Object.entries(collections)) {
      const { set, names } = collect()
      index[prefix] = names
      const shards: string[] = []
      for (let start = 0; start < names.length; start += SHARD_SIZE) {
        const shard = getIcons(set, names.slice(start, start + SHARD_SIZE))
        shards.push(emit(`${prefix}/${shards.length}.json`, shard))
      }
      entries.push(`${JSON.stringify(prefix)}: [${shards.join(', ')}]`)
    }
    const indexUrl = emit('index.json', index)

    // plain JavaScript with a separate declaration file, so the type checker never resolves the `?url` imports
    addTemplate({
      filename: `${dir}/shards.js`,
      write: true,
      getContents: () =>
        [
          ...imports,
          `export const SHARD_SIZE = ${SHARD_SIZE}`,
          `export const index = ${indexUrl}`,
          `export const shards = {${entries.join(', ')}}`,
        ].join('\n'),
    })
    addTemplate({
      filename: `${dir}/shards.d.ts`,
      write: true,
      getContents: () =>
        [
          `export declare const SHARD_SIZE: number`,
          `export declare const index: string`,
          `export declare const shards: Record<string, string[]>`,
        ].join('\n'),
    })
  },
})
