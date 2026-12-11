import { onScopeDispose, watch, type Ref } from 'vue'
import type { RouteLocation, RouteLocationNormalized, Router } from 'vue-router'

/**
 * A modal or drawer that Back can close
 */
interface Overlay {
  open: Ref<boolean>
  dismissible: () => boolean
}

export interface ModalHistory {
  /**
   * Give the overlay its own history entry while `open` is true, so Back closes it instead of leaving the page
   *
   * Call it from the overlay's setup. The entry goes away when the overlay closes or its scope is disposed
   *
   * @param dismissible False while Back must leave the overlay open, such as during an operation it waits for
   */
  track(open: Ref<boolean>, dismissible?: () => boolean): void
  /**
   * Resolves once the history holds one entry per open overlay
   */
  idle(): Promise<void>
}

/**
 * Give each open overlay a history entry of the current page, so Back closes the overlay
 *
 * An entry has the URL of the page and its depth in `history.state.modal`. A page replacing its query, like the records filter, keeps `history.state`
 */
export function createModalHistory(router: Router): ModalHistory {
  const history = router.options.history
  // the open overlays, the innermost last
  const stack: Overlay[] = []
  // the navigation in flight. true from the moment we start one until it reaches the guards
  let navigation: RouteLocationNormalized | true | null = null
  // true while the navigation in flight is one we started to match the stack
  let ours = false
  // true while the navigation in flight is Back, Forward or a reload
  let popping = false
  // the first location of each navigation we redirected to the modal's entry. A redirect keeps the history state we gave, so the redirects that follow need nothing more from us
  const replaced = new WeakSet<RouteLocation>()
  let scheduled = false
  let waiting: (() => void)[] = []

  function depth(): number {
    const modal = history.state?.modal
    return typeof modal === 'number' ? modal : 0
  }

  /**
   * Close the overlays from the top down to `length`, stopping at one that can't be dismissed
   */
  function closeAbove(length: number) {
    for (const overlay of stack.slice(length).reverse()) {
      if (!overlay.dismissible()) {
        return
      }
      overlay.open.value = false
    }
  }

  router.beforeEach((to, from) => {
    navigation = to
    // on a pop, the history is already at `to`
    popping = history.location === to.fullPath
    // when we go back to close an overlay, the entry below can hold an older query. The page may have replaced its query while the overlay was open, so we keep the current one
    if (
      popping &&
      ours &&
      to.path === from.path &&
      to.fullPath !== from.fullPath
    ) {
      const { path, query, hash } = from
      return { path, query, hash, replace: true }
    }
    // a push from a modal's entry to another page replaces that entry, so Back returns to the page in one press
    // another guard may have redirected the push already, such as the route middleware bringing back a page's query
    const first = to.redirectedFrom ?? to
    if (
      !popping &&
      depth() > 0 &&
      to.path !== from.path &&
      !replaced.has(first)
    ) {
      replaced.add(first)
      const { path, query, hash } = to
      return { path, query, hash, replace: true, state: { modal: 0 } }
    }
  })

  router.afterEach((to, from, failure) => {
    // `afterEach` also reports the navigations that a newer one replaced
    if (to !== navigation) {
      return
    }
    navigation = null
    // only the user moving through the history opens or closes overlays
    // a push or replace by the app can land below the stack, like a query replaced before the modal's entry exists
    const arrived = popping && !ours
    ours = false
    if (failure) {
      schedule()
      return
    }
    if (to.path !== from.path) {
      // the overlays belong to the page we left
      for (const overlay of stack.slice().reverse()) {
        overlay.open.value = false
      }
      stack.length = 0
    }
    if (arrived && depth() < stack.length) {
      // the user went back. `settle` pushes the entry of an overlay that can't be dismissed again
      closeAbove(depth())
    } else if (arrived && depth() > stack.length) {
      // Forward or a reload onto the entry of an overlay that is closed now
      const { path, query, hash } = to
      navigation = ours = true
      router
        .replace({
          path,
          query,
          hash,
          state: { modal: stack.length },
          force: true,
        })
        // `onError` resets the state
        .catch(() => {})
    }
    schedule()
  })

  router.onError(() => {
    navigation = null
    ours = false
    schedule()
  })

  function schedule() {
    if (scheduled) {
      return
    }
    scheduled = true
    // an overlay can close right before the app navigates away, like the scanner going to the greeting. we wait one task, so that navigation has reached its guards and we leave the history to it
    setTimeout(settle)
  }

  /**
   * Push or pop one step of history towards one entry per open overlay
   */
  function settle() {
    scheduled = false
    // `afterEach` settles again
    if (navigation) {
      return
    }
    const current = depth()
    if (current === stack.length) {
      waiting.forEach((resolve) => resolve())
      waiting = []
      return
    }
    navigation = ours = true
    if (current < stack.length) {
      const { path, query, hash } = router.currentRoute.value
      router
        .push({ path, query, hash, state: { modal: current + 1 }, force: true })
        // `onError` resets the state
        .catch(() => {})
    } else {
      router.go(stack.length - current)
    }
  }

  return {
    track(open, dismissible = () => true) {
      const overlay: Overlay = { open, dismissible }
      function remove() {
        const index = stack.indexOf(overlay)
        if (index !== -1) {
          stack.splice(index, 1)
        }
      }
      if (open.value) {
        stack.push(overlay)
        schedule()
      }
      // synchronous, so an overlay closing and another opening in the same tick are both on the stack when we settle
      watch(
        open,
        (value) => {
          remove()
          if (value) {
            stack.push(overlay)
          }
          schedule()
        },
        { flush: 'sync' },
      )
      onScopeDispose(() => {
        remove()
        schedule()
      })
    },
    idle() {
      if (!scheduled && !navigation && depth() === stack.length) {
        return Promise.resolve()
      }
      return new Promise((resolve) => waiting.push(resolve))
    },
  }
}
