export function useManagedDate(key: string) {
  const date = ref<Date | null>(null)

  watch(date, (to, from) => {
    console.debug(
      `${key} - changed ${from ? from.toISOString() : from} -> ${to ? to.toISOString() : to}`,
    )
    if (to) {
      localStorage.setItem(key, to.toISOString())
    } else {
      localStorage.removeItem(key)
    }
  })

  return {
    mounted: () => {
      const stored = localStorage.getItem(key)
      if (stored) {
        date.value = new Date(stored)
      }
    },
    date,
    now() {
      date.value = new Date()
    },
    clear() {
      date.value = null
    },
  }
}
