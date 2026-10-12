import { createMemoryHistory, createWebHistory } from 'vue-router'
import type { RouterConfig } from 'nuxt/schema'

/**
 * `window.addEventListener`, narrowed to the call `createWebHistory` makes. `Window`'s own overloads resolve against the worker's event map here, because PGlite's worker brings that lib in
 */
type AddListener = (type: string, listener: unknown, options?: unknown) => void

/**
 * Nuxt builds the router's history with this factory instead of calling `createWebHistory` itself
 *
 * We skip the `pagehide` listener `createWebHistory` registers. It calls `history.replaceState` while the page enters the back/forward cache, and Chrome then evicts the page with `IgnoreEventAndEvict`
 */
export default <RouterConfig>{
  history: (base) => {
    if (import.meta.server) {
      return createMemoryHistory(base)
    }
    const add = window.addEventListener as AddListener
    const skipPagehide: AddListener = (type, listener, options) => {
      if (type === 'pagehide') {
        return
      }
      add.call(window, type, listener, options)
    }
    ;(window as { addEventListener: AddListener }).addEventListener =
      skipPagehide
    try {
      return createWebHistory(base)
    } finally {
      ;(window as { addEventListener: AddListener }).addEventListener = add
    }
  },
}
