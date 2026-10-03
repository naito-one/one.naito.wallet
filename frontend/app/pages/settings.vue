<script setup lang="ts">
import { and, eq, not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { APIError } from '~/lib/client'
import {
  changePassword,
  checkPassword,
  latestPeers,
  lockedSession,
  nextAccountKeys,
  session,
} from '~/lib/session'
import { REKEYED_TABLES } from '~/sync/registry'
import { createLocalStore } from '~/sync/store'

const localePath = useLocalePath()
const toast = useToast()
const { localeProperties } = useI18n()
const { $sync, $rotation } = useNuxtApp()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

const state = reactive({ current: '', next: '', repeat: '' })
const busy = ref(false)
const progress = ref('')

/**
 * A wallet the user owns, with the grants they issued on it, which the rotation the password change is followed by either reissues or drops
 */
interface Owned {
  walletId: string
  name: string
  issued: { grant: schema.WalletGrant; peer?: schema.KnownUser }[]
}

/**
 * The lists the user is asked to confirm, or null before they asked to change the password (docs/security-whitepaper.md, Section 5.4, step 1)
 */
const confirming = ref<Owned[] | null>(null)

/**
 * Whether each issued grant keeps access through the rotation, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

// todo use ErrorToast
function fail(e: unknown, title = 'Changing the password failed') {
  console.error(e)
  toast.add({
    title,
    description: String(e),
    color: 'error',
    icon: 'i-material-symbols-error-outline-rounded',
  })
}

/**
 * @throws If the change can't start: the session isn't trusted, so the rotations it is followed by would be lost with the tab, or a rotation is running, whose key the change would wrap for the new keys before its rows are re-encrypted
 */
function checkCanChange() {
  if (!session.value?.trusted) {
    throw new Error('Changing the password needs a session on a trusted device')
  }
  if ($rotation.status.rotating.length > 0) {
    throw new Error('Wait for the wallets being rotated to finish first')
  }
}

/**
 * Check the passwords, then show who keeps access to each wallet the user owns
 */
async function onSubmit() {
  if (busy.value) {
    return
  }
  if (state.next !== state.repeat) {
    toast.add({ title: "The new passwords don't match", color: 'error' })
    return
  }
  busy.value = true
  try {
    // rotating is long, so a wrong password is caught before it starts
    checkPassword(state.current)
    checkCanChange()
    const { userId } = session.value!
    // the server refuses a change that leaves out a known-users entry, deleted ones included, and a first sync leaves those out
    await $sync.resyncKnownUsers()
    await $sync.settle(REKEYED_TABLES, [], { everyRowOpened: true })
    const { grants, knownUsers } =
      await createLocalStore(db).grantsAndKnownUsers()
    const peers = latestPeers(knownUsers)
    // every wallet the user owns is rotated, one whose row isn't stored here included
    const owned = await db
      .select({
        walletId: schema.walletGrants.walletId,
        name: schema.wallets.name,
      })
      .from(schema.walletGrants)
      .leftJoin(
        schema.wallets,
        eq(schema.wallets.id, schema.walletGrants.walletId),
      )
      .where(
        and(
          eq(schema.walletGrants.userId, userId),
          eq(schema.walletGrants.grantedBy, userId),
          not(schema.walletGrants.deleted),
        ),
      )
    confirming.value = owned.map(({ walletId, name }) => ({
      walletId,
      name: name ?? walletId,
      issued: grants
        .filter(
          (g) =>
            g.walletId === walletId &&
            g.grantedBy === userId &&
            g.userId !== userId &&
            !g.deleted,
        )
        .map((grant) => ({ grant, peer: peers.get(grant.userId) })),
    }))
    for (const key of Object.keys(keep)) {
      delete keep[key]
    }
    for (const { issued } of confirming.value) {
      for (const { grant } of issued) {
        keep[grant.id] = true
      }
    }
  } catch (e) {
    fail(e)
  } finally {
    busy.value = false
  }
}

/**
 * Replace the account's keys, then rotate every wallet the user owns under the new ones, for the users they confirmed (docs/security-whitepaper.md, Section 5.4)
 */
async function onConfirm() {
  const owned = confirming.value
  if (!owned || busy.value) {
    return
  }
  busy.value = true
  const kept = new Map(
    owned.map(({ walletId, issued }) => [
      walletId,
      issued
        .filter(({ grant }) => keep[grant.id])
        .map(({ grant: { id, userId, accessLevel } }) => ({
          id,
          userId,
          accessLevel,
        })),
    ]),
  )
  try {
    checkCanChange()
    const next = nextAccountKeys(state.next)
    // stored before the keys are replaced, so a device that stops right after still rotates every wallet once unlocked with the new password
    for (const [walletId, grants] of kept) {
      await $rotation.prepare(walletId, grants, next.sign.publicKey)
    }
    progress.value = 'Replacing your keys'
    const { grants, knownUsers } =
      await createLocalStore(db).grantsAndKnownUsers()
    let rekeyed
    try {
      rekeyed = await changePassword(state.current, next, grants, knownUsers)
    } catch (e) {
      // the server refused, so the rotations will never run. without an answer the change may have gone through, and they run once unlocked with the new password
      if (e instanceof APIError) {
        for (const walletId of kept.keys()) {
          await $rotation.discard(walletId)
        }
      }
      throw e
    }
    await $sync.applyRemote('wallet_grants_issued', rekeyed.grants)
    await $sync.applyRemote('known_users', rekeyed.knownUsers)
    Object.assign(state, { current: '', next: '', repeat: '' })
    confirming.value = null
    toast.add({ title: 'Password changed', color: 'success' })
  } catch (e) {
    fail(e)
    busy.value = false
    progress.value = ''
    return
  }
  try {
    for (const [i, [walletId, grants]] of [...kept].entries()) {
      progress.value = `Rotating wallet ${i + 1} of ${kept.size}`
      await $rotation.rotate(walletId, grants)
    }
  } catch (e) {
    // the password already changed. every rotation is stored, and resuming tries them again in the background
    fail(e, 'Giving your wallets new keys failed, trying again')
    void $rotation.resume()
  } finally {
    busy.value = false
    progress.value = ''
  }
}

function verifiedAt(peer?: schema.KnownUser) {
  return peer
    ? peer.verifiedAt.toLocaleString(localeProperties.value.language)
    : '?'
}
</script>

<template>
  <div class="mx-auto flex max-w-xl flex-col gap-4 p-4">
    <h1 class="text-2xl">Change password</h1>
    <p class="text-sm">
      Your keys change with your password, so every other device is logged out,
      your known users need your new greeting link, and wallets others shared
      with you have to be shared again once they verified it. Every wallet you
      own gets a new key after, which takes longer the more it holds. Keep this
      page open until it's done.
    </p>
    <form
      v-if="!confirming"
      class="flex flex-col gap-2"
      @submit.prevent="onSubmit"
    >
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
    <!-- the whole list is shown, since this is where the server could replay an old known user, whose keys it knows, as the latest version of a peer who keeps access -->
    <div v-else class="flex flex-col gap-4">
      <p>
        Everyone you keep checked gets access to your wallets again under your
        new keys. Check the version and the verification date of each one. If
        one of them isn't the version you verified, uncheck them: they lose
        access, and you can verify them again with a greeting link and share the
        wallet with them afterwards.
      </p>
      <div v-for="wallet of confirming" :key="wallet.walletId">
        <h2 class="font-semibold">{{ wallet.name }}</h2>
        <ul v-if="wallet.issued.length" class="flex flex-col gap-2">
          <li v-for="{ grant, peer } of wallet.issued" :key="grant.id">
            <UCheckbox v-model="keep[grant.id]" size="xl">
              <template #label>
                {{ peer?.nickname ?? grant.userId }}, {{ grant.accessLevel }}
              </template>
              <template #description>
                Version {{ peer?.version ?? '?' }}, verified on
                {{ verifiedAt(peer) }}
              </template>
            </UCheckbox>
          </li>
        </ul>
        <p v-else class="text-sm">Only you</p>
      </div>
      <div class="flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          :disabled="busy"
          @click="confirming = null"
        >
          {{ $t('general.cancel') }}
        </UButton>
        <UButton block :loading="busy" @click="onConfirm">Confirm</UButton>
      </div>
      <p v-if="progress" class="text-sm">
        {{ progress }}, {{ $sync.status.pending }} changes waiting to upload
      </p>
    </div>
  </div>
</template>
