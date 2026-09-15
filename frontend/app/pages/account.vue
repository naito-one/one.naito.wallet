<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import {
  changePassword,
  checkPassword,
  lockedSession,
  session,
} from '~/lib/session'
import { REKEYED_TABLES } from '~/sync/registry'
import { createLocalStore } from '~/sync/store'

const localePath = useLocalePath()
const toast = useToast()
const { $sync, $rotation } = useNuxtApp()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

const state = reactive({ current: '', next: '', repeat: '' })
const busy = ref(false)
const progress = ref('')

/**
 * Rotate every wallet the user owns, then replace the account's keys (docs/security-whitepaper.md, Section 5.4)
 */
async function onSubmit() {
  if (state.next !== state.repeat) {
    toast.add({ title: "The new passwords don't match", color: 'error' })
    return
  }
  busy.value = true
  try {
    // rotating is long, so a wrong password is caught before it starts
    checkPassword(state.current)
    const { userId } = session.value!
    await $sync.settle(REKEYED_TABLES)
    const owned = await db
      .select({ walletId: schema.walletGrants.walletId })
      .from(schema.walletGrants)
      .where(
        and(
          eq(schema.walletGrants.userId, userId),
          eq(schema.walletGrants.grantedBy, userId),
          not(schema.walletGrants.deleted),
        ),
      )
    for (const [i, { walletId }] of owned.entries()) {
      progress.value = `Rotating wallet ${i + 1} of ${owned.length}`
      await $rotation.rotate(walletId)
    }
    progress.value = 'Replacing your keys'
    await $sync.settle(REKEYED_TABLES)
    const { grants, knownUsers } =
      await createLocalStore(db).grantsAndKnownUsers()
    const rekeyed = await changePassword(
      state.current,
      state.next,
      grants,
      knownUsers,
    )
    await $sync.applyRemote('wallet_grants_issued', rekeyed.grants)
    await $sync.applyRemote('known_users', rekeyed.knownUsers)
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
    progress.value = ''
  }
}
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col gap-4 p-4">
    <h1 class="text-2xl">Change password</h1>
    <p class="text-sm">
      Your keys change with your password, so every other device is logged out,
      your known users need your new greeting link, and wallets others shared
      with you have to be shared again once they verified it. Every wallet you
      own gets a new key first, which takes longer the more it holds. Keep this
      page open until it's done.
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
      <p v-if="progress" class="text-sm">
        {{ progress }}, {{ $sync.status.pending }} changes waiting to upload
      </p>
    </form>
  </div>
</template>
