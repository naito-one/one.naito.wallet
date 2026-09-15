<script setup lang="ts">
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { changePassword, lockedSession, session } from '~/lib/session'

const localePath = useLocalePath()
const toast = useToast()
const { $sync } = useNuxtApp()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

const state = reactive({ current: '', next: '', repeat: '' })
const busy = ref(false)

async function onSubmit() {
  if (state.next !== state.repeat) {
    toast.add({ title: "The new passwords don't match", color: 'error' })
    return
  }
  busy.value = true
  try {
    // everything rewritten under the new keys must be complete first
    await $sync.settle([
      'known_user',
      'wallet_access_held',
      'wallet_access_issued',
    ])
    const [grants, knownUsers] = await Promise.all([
      db.select().from(schema.walletAccess),
      db.select().from(schema.knownUser),
    ])
    const rekeyed = await changePassword(
      state.current,
      state.next,
      grants,
      knownUsers,
    )
    await $sync.applyRemote('wallet_access_issued', rekeyed.grants)
    await $sync.applyRemote('known_user', rekeyed.knownUsers)
    Object.assign(state, { current: '', next: '', repeat: '' })
    toast.add({ title: 'Password changed', color: 'success' })
  } catch (e) {
    console.error(e)
    toast.add({
      title: 'Changing the password failed',
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline',
    })
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col gap-4 p-4">
    <h1 class="text-2xl">Change password</h1>
    <p class="text-sm">
      Your keys change with your password, so every other device is logged out,
      your known users need your new greeting link, and wallets others shared
      with you have to be shared again once they verified it.
    </p>
    <form class="flex flex-col gap-2" @submit.prevent="onSubmit">
      <UFormField label="Current password">
        <UInput v-model="state.current" type="password" />
      </UFormField>
      <UFormField label="New password">
        <UInput v-model="state.next" type="password" />
      </UFormField>
      <UFormField label="Repeat the new password">
        <UInput v-model="state.repeat" type="password" />
      </UFormField>
      <UButton
        type="submit"
        :loading="busy"
        :disabled="!state.current || !state.next"
      >
        Change password
      </UButton>
    </form>
  </div>
</template>
