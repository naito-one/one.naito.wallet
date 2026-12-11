import type { LocationQuery } from 'vue-router'

/**
 * Last query of each page, by path. The path holds the wallet id, so each wallet keeps its own. Lost when the app closes, so a forgotten filter never outlives the session
 */
const remembered = new Map<string, LocationQuery>()

/**
 * Remember the query of a navigation, and get the query to bring back instead
 *
 * A page entered from another page without a query gets back the one it had when the user left it. A page already shown keeps whatever query it changes to, even an empty one, so clearing it sticks
 *
 * @param fromPath Path of the page being left
 * @returns The query to navigate to instead, or null to keep the navigation as it is
 */
export function queryToRestore(
  path: string,
  query: LocationQuery,
  fromPath: string,
): LocationQuery | null {
  const last = remembered.get(path)
  if (
    path !== fromPath &&
    Object.keys(query).length === 0 &&
    last &&
    Object.keys(last).length > 0
  ) {
    return last
  }
  remembered.set(path, query)
  return null
}
