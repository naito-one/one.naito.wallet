import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { getIcons } from '@iconify/utils'
import type { IconifyJSON } from '@iconify/types'
import { addTemplate, defineNuxtModule } from 'nuxt/kit'

// icons a category can take, served from lazily loaded chunks instead of the Iconify API
// each collection keeps one variant per icon
// every SHARD_SIZE names in display order share one chunk, so scrolling the picker loads neighbouring chunks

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
    nuxt.options.alias['#category-icons'] = join(nuxt.options.buildDir, dir)

    const index: Record<string, string[]> = {}
    const imports: string[] = []
    for (const [prefix, collect] of Object.entries(collections)) {
      const { set, names } = collect()
      index[prefix] = names
      const shards: string[] = []
      for (let start = 0; start < names.length; start += SHARD_SIZE) {
        const filename = `${dir}/${prefix}/${shards.length}.json`
        const shard = getIcons(set, names.slice(start, start + SHARD_SIZE))
        addTemplate({
          filename,
          write: true,
          getContents: () => JSON.stringify(shard),
        })
        shards.push(`() => import('./${prefix}/${shards.length}.json')`)
      }
      imports.push(`${JSON.stringify(prefix)}: [${shards.join(', ')}]`)
    }

    addTemplate({
      filename: `${dir}/index.json`,
      write: true,
      getContents: () => JSON.stringify(index),
    })
    // plain JavaScript with a separate declaration file, so the type checker never reads the icon data
    addTemplate({
      filename: `${dir}/shards.js`,
      write: true,
      getContents: () =>
        [
          `export const SHARD_SIZE = ${SHARD_SIZE}`,
          `export const index = () => import('./index.json')`,
          `export const shards = {${imports.join(', ')}}`,
        ].join('\n'),
    })
    addTemplate({
      filename: `${dir}/shards.d.ts`,
      write: true,
      getContents: () =>
        [
          `import type { IconifyJSON } from '@iconify/types'`,
          `export declare const SHARD_SIZE: number`,
          `export declare const index: () => Promise<{ default: Record<string, string[]> }>`,
          `export declare const shards: Record<string, (() => Promise<{ default: IconifyJSON }>)[]>`,
        ].join('\n'),
    })
  },
})
