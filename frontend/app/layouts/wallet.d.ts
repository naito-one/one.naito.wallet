import type { RouteLocationNormalizedLoaded } from 'vue-router'

declare module '#app' {
  interface PageMeta {
    /**
     * Where the wallet layout's back button leads. A page setting it shows the button instead of the navigation menu
     *
     * A function, because `definePageMeta` is read at build time and can't hold a reactive value. It gets the route to read its params
     */
    backTo?: (route: RouteLocationNormalizedLoaded) => string
  }
}
