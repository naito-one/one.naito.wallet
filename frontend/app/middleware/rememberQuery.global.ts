import { queryToRestore } from '~/lib/rememberedQuery'

declare module '#app' {
  interface PageMeta {
    /**
     * Bring back the page's query when the user comes back to it during the session. The query holds the page's filters
     */
    rememberQuery?: boolean
  }
}

/**
 * Bring back the filters of a page the user comes back to, see `queryToRestore`
 */
export default defineNuxtRouteMiddleware((to, from) => {
  if (!to.meta.rememberQuery) {
    return
  }
  const query = queryToRestore(to.path, to.query, from.path)
  if (query) {
    return navigateTo({ path: to.path, query }, { replace: true })
  }
})
