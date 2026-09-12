import { ref, watch } from 'vue'

export interface Session {
  token: string
  userId: string
}

const KEY = 'nt1:wallet:session'

function read(): Session | null {
  try {
    const stored = localStorage.getItem(KEY)
    return stored ? JSON.parse(stored) : null
  } catch {
    return null
  }
}

/**
 * The logged-in user, as returned by `POST /api/users` or `POST /api/sessions`
 *
 * TODO: Phase 3, set by the login and registration flow, which derives the authentication key (docs/security-whitepaper.md, Section 5)
 */
export const session = ref<Session | null>(read())

watch(session, (value) => {
  if (value) {
    localStorage.setItem(KEY, JSON.stringify(value))
  } else {
    localStorage.removeItem(KEY)
  }
})
