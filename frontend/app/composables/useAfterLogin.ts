/**
 * Get the page to open after login or signup. That is the `redirect` query param, or the home page by default
 */
export default function useAfterLogin() {
  const route = useRoute()
  const localePath = useLocalePath()
  return computed(() => {
    const redirect = route.query.redirect
    // only a path on this site, so a crafted link can't send the user to another site. browsers read `/\` like `//`
    return typeof redirect === 'string' &&
      redirect.startsWith('/') &&
      !redirect.startsWith('//') &&
      !redirect.startsWith('/\\')
      ? redirect
      : localePath('/')
  })
}
