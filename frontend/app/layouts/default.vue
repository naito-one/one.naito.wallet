<script setup lang="ts">
import {
  lockedSession,
  logout,
  pendingChanges,
  session,
  unlock,
} from '~/lib/session'

const localePath = useLocalePath()
const route = useRoute()
const toast = useToast()
const { $rotation } = useNuxtApp()

// TODO: quick and dirty, until the interface is ported
const showUnlock = computed(
  () =>
    lockedSession.value !== null &&
    ![localePath('/login'), localePath('/signup')].includes(route.path),
)
const password = ref('')
const unlocking = ref(false)

async function onUnlock() {
  unlocking.value = true
  try {
    await unlock(password.value)
    password.value = ''
  } catch (e) {
    console.error(e)
    toast.add({
      title: 'Unlocking failed',
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline',
    })
  } finally {
    unlocking.value = false
  }
}

async function onLogout() {
  // the flag names this session, so nothing else can complete the rotation (docs/security-whitepaper.md, Section 8.3)
  // TODO: adjust message based on wether session is trusted or not. if trusted, the warning is about remembering the old and new password in case the session expired by the time we are back
  if (
    $rotation.status.rotating.length > 0 &&
    !confirm(
      'A wallet is getting a new key on this device. Logging out now locks it for good, and only forking it recovers its contents. Log out anyway?',
    )
  ) {
    return
  }
  const pending = pendingChanges()
  // TODO: like above, only lost if untrusted device
  if (
    pending > 0 &&
    !confirm(
      `${pending} changes haven't been uploaded yet and will be lost. Log out anyway?`,
    )
  ) {
    return
  }
  await logout()
  await navigateTo(localePath('/login'))
}
</script>
<template>
  <main class="relative h-0 min-h-screen bg-neutral-100 pt-16">
    <header
      class="fixed top-0 left-0 z-20 flex h-16 w-full items-center gap-4 bg-white p-4 shadow"
    >
      <template v-if="session">
        <ULink :to="localePath('/')">Wallets</ULink>
        <ULink :to="localePath('/known-users')">Known users</ULink>
        <ULink :to="localePath('/account')">Account</ULink>
        <span class="ml-auto"> Welcome {{ session.username }} </span>
        <UButton @click="onLogout"> Logout </UButton>
      </template>
    </header>
    <slot />
    <UModal
      :open="showUnlock"
      :dismissible="false"
      :close="false"
      :title="`Unlock ${lockedSession?.username}`"
    >
      <template #body>
        <form class="flex flex-col gap-2" @submit.prevent="onUnlock">
          <UInput
            v-model="password"
            type="password"
            placeholder="Password"
            autofocus
          />
          <div class="flex gap-2">
            <UButton type="submit" :loading="unlocking" :disabled="!password">
              Unlock
            </UButton>
            <UButton color="neutral" variant="ghost" @click="onLogout">
              Log out
            </UButton>
          </div>
        </form>
      </template>
    </UModal>
  </main>
</template>
