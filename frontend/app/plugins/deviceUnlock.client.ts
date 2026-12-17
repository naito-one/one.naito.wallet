import { restoreSession, unlockFromDevice } from '~/lib/session'

// the apps unlock with the secret they keep in the phone, so the user only types their password at login
// we wait for the restored session before the first page, so the page doesn't show a logged-out user
export default defineNuxtPlugin(async () => {
  if (import.meta.native) {
    await restoreSession()
    void unlockFromDevice()
  }
})
