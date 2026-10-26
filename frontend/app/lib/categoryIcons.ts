import type { IconifyJSON } from '@iconify/types'
import { index, SHARD_SIZE, shards } from '#category-icons/shards'

// icons a category can take, built by modules/categoryIcons.ts
// we never ask the Iconify API for an icon, since a category's icon is wallet data

/**
 * Position of each icon name in display order, per collection. Loaded once
 */
let positions: Promise<Record<string, Map<string, number>>> | undefined

function loadPositions() {
  positions ??= index().then(({ default: names }) =>
    Object.fromEntries(
      Object.entries(names).map(([prefix, list]) => [
        prefix,
        new Map(list.map((name, position) => [name, position])),
      ]),
    ),
  )
  return positions
}

export const iconPrefixes = Object.keys(shards)

/**
 * Full names of every icon, such as `material-symbols:home-outline-rounded`, in display order
 */
export async function categoryIconNames() {
  const { default: names } = await index()
  return Object.entries(names).flatMap(([prefix, list]) =>
    list.map((name) => `${prefix}:${name}`),
  )
}

/**
 * Load the chunks holding the given icon names. A name outside the set gets no data, so it renders as nothing
 */
export async function loadCategoryIcons(
  names: string[],
  prefix: string,
): Promise<IconifyJSON> {
  const known = (await loadPositions())[prefix] ?? new Map()
  const needed = new Set<number>()
  for (const name of names) {
    const position = known.get(name)
    if (position !== undefined) {
      needed.add(Math.floor(position / SHARD_SIZE))
    }
  }
  // a chunk failing to load only loses its own icons
  const settled = await Promise.allSettled(
    [...needed].map(async (shard) => (await shards[prefix]![shard]!()).default),
  )
  const loaded = settled.flatMap((result) =>
    result.status === 'fulfilled' ? [result.value] : [],
  )
  return loaded.reduce<IconifyJSON>(
    (all, shard) => ({
      ...shard,
      icons: { ...all.icons, ...shard.icons },
      aliases: { ...all.aliases, ...shard.aliases },
    }),
    { prefix, icons: {} },
  )
}
