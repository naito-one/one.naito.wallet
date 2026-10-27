import { createModalHistory } from '~/lib/modalHistory'

export default defineNuxtPlugin(() => ({
  provide: { modalHistory: createModalHistory(useRouter()) },
}))
