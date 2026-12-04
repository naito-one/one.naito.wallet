import { unlockFromDevice } from '~/lib/session'

// the apps unlock with the secret they keep in the phone, so the user only types their password at login
export default defineNuxtPlugin(() => {
  if (import.meta.native) {
    void unlockFromDevice()
  }
})
