/**
 * A param of the route's query, as a ref
 *
 * Writing it replaces the history entry and keeps the other params. The fallback is left out of the URL
 *
 * @param allowed Values the param may take. Any other reads as the fallback. Any text when left out
 */
export default function useQueryParam<T extends string>(
  name: string,
  fallback: T,
  allowed?: readonly T[],
) {
  const route = useRoute()
  const router = useRouter()
  return computed<T>({
    get: () => {
      const raw = route.query[name]
      const value = (Array.isArray(raw) ? raw[0] : raw) ?? ''
      const valid = allowed ? allowed.includes(value as T) : value !== ''
      return valid ? (value as T) : fallback
    },
    set: (value) => {
      router.replace({
        query: {
          ...route.query,
          [name]: value === fallback ? undefined : value,
        },
      })
    },
  })
}
