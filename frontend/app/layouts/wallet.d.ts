import type { RouteLocationNormalizedLoaded } from 'vue-router'

declare module '#app' {
  interface PageMeta {
    /**
     * Where the wallet layout's back button leads. A page that sets it is shown with that button in place of the navigation menu, so a detail page replaces the menu with a way back to the list it was opened from
     *
     * A function rather than a path, since `definePageMeta` is read at build time, so the value can't be reactive. The route is given so params can be extracted
     */
    backTo?: (route: RouteLocationNormalizedLoaded) => string
  }
}
