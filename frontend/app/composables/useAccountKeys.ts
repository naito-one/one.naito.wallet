import type { AccountKeys } from '~/lib/crypto/account'

// store keys in memory. this means a page refresh requires entering the password again
// TODO: think about storing in local storage, maybe only if user said "trust this device" or something
const accountKeys = ref<AccountKeys | null>(null)

export default function useAccountKeys() {
  return accountKeys
}
