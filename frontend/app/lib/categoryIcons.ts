import type { IconifyJSON } from '@iconify/types'
import { Duration } from 'luxon'
import { index, SHARD_SIZE, shards } from '#category-icons/shards'

// icons a category can take, built by modules/categoryIcons.ts
// we never ask the Iconify API for an icon, since a category's icon is wallet data

const FIRST_RETRY_DELAY = Duration.fromObject({ seconds: 1 }).toMillis()
const MAX_RETRY_DELAY = Duration.fromObject({ seconds: 30 }).toMillis()

/**
 * Fetch a JSON file, retrying until it arrives
 *
 * Iconify never retries an icon whose loader failed. So our loader must not fail on a request that can succeed later, such as one sent while sync uploads saturate the server
 */
async function fetchJson<T>(url: string): Promise<T> {
  let delay = FIRST_RETRY_DELAY
  let data = await tryFetchJson<T>(url)
  while (data === undefined) {
    await new Promise((resolve) => setTimeout(resolve, delay))
    delay = Math.min(delay * 2, MAX_RETRY_DELAY)
    data = await tryFetchJson<T>(url)
  }
  return data
}

/**
 * Fetch a JSON file once. Returns undefined on a network error, an error status or a body cut short
 */
async function tryFetchJson<T>(url: string): Promise<T | undefined> {
  try {
    const response = await fetch(url)
    return response.ok ? await response.json() : undefined
  } catch {
    return undefined
  }
}

/**
 * Position of each icon name in display order, per collection. Loaded once
 */
let positions: Promise<Record<string, Map<string, number>>> | undefined

function loadPositions() {
  positions ??= fetchJson<Record<string, string[]>>(index).then((names) =>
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
  const names = await fetchJson<Record<string, string[]>>(index)
  return Object.entries(names).flatMap(([prefix, list]) =>
    list.map((name) => `${prefix}:${name}`),
  )
}

/**
 * Load the files holding the given icon names. A name outside the set gets no data, so it renders as nothing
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
  const loaded = await Promise.all(
    [...needed].map((shard) => fetchJson<IconifyJSON>(shards[prefix]![shard]!)),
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
