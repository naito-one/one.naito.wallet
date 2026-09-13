import { ref, watch } from 'vue'

export interface Session {
  token: string
  userId: string
}

const KEY = 'nt1:wallet:session'

const accountKeys = useAccountKeys()

function read(): Session | null {
  try {
    const stored = localStorage.getItem(KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

const s = ref<Session | null>(null)

/**
 * The logged-in user, as returned by `POST /api/users` or `POST /api/sessions`
 *
 * Can only be set if accountKeys are set
 */
const session = computed({
  get() {
    return s.value
  },
  set(value) {
    if (accountKeys.value) {
      s.value = value
    }
  },
})

session.value = read()

watch(session, (value) => {
  if (value) {
    localStorage.setItem(KEY, JSON.stringify(value))
  } else {
    localStorage.removeItem(KEY)
  }
})

export default function useSession() {
  return session
}
