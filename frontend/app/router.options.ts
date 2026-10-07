import { createMemoryHistory, createWebHistory } from 'vue-router'
import type { RouterConfig } from 'nuxt/schema'

/**
 * `window.addEventListener`, narrowed to the one call `createWebHistory` makes. `Window`'s own overloads resolve against the worker's event map here, since the local database's worker brings that lib in
 */
type AddListener = (type: string, listener: unknown, options?: unknown) => void

/**
 * Nuxt builds the router's history with this factory instead of calling `createWebHistory` itself
 *
 * `createWebHistory` registers a `pagehide` listener that saves the scroll position with `history.replaceState`. That listener runs on the persisted `pagehide` that freezes the page into the back/forward cache too, and Chrome evicts a frozen page that commits a same-document navigation, so every restore failed with `IgnoreEventAndEvict`. Declining that one registration, for the length of the call that makes it, is what keeps the page restorable. See `docs/decisions.md`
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
