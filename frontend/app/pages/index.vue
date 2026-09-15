<script setup lang="ts">
import { and, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { AccessLevel } from '~/lib/crypto/grant'
import { claimWallet, lockedSession, session, shareWallet } from '~/lib/session'
import { deleteWallet } from '~/lib/wallet'

// issued grants too, so sharing again updates the grant the server already holds
definePageMeta({
  sync: ['wallet', 'wallet_access_issued', 'wallet_access_held'],
})

const localePath = useLocalePath()
const toast = useToast()
const { status } = useNuxtApp().$sync

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

type WalletWithAccess = schema.Wallet & Pick<schema.WalletAccess, 'accessLevel'>

// past the redirect above, one of the two is set
const { userId } = (session.value ?? lockedSession.value)!

// every wallet stored locally. Revoked access will automatically remove the wallet at the moment
// TODO: the UI should note a revoked access and propose to the user to push their own copy or delete the local wallet
const walletsWithAccess = liveIncrementalQuery<WalletWithAccess[]>(
  db
    .select({
      ...getTableColumns(schema.wallet),
      accessLevel: schema.walletAccess.accessLevel,
    })
    .from(schema.wallet)
    // only our own grant, since grants we issued are stored too and the live query needs one row per wallet
    .innerJoin(
      schema.walletAccess,
      and(
        eq(schema.walletAccess.walletId, schema.wallet.id),
        eq(schema.walletAccess.userId, userId),
      ),
    )
    .where(not(schema.wallet.deleted))
    .orderBy(schema.wallet.created),
  schema.wallet.id,
)

const peers = liveIncrementalQuery(
  db
    .select()
    .from(schema.knownUser)
    .where(not(schema.knownUser.deleted))
    .orderBy(schema.knownUser.nickname),
  schema.knownUser.id,
)
const sharing = ref<{
  wallet: WalletWithAccess
  userId?: string
  accessLevel: AccessLevel
} | null>(null)
const showShare = computed({
  get: () => sharing.value !== null,
  set: (open) => {
    if (!open) {
      sharing.value = null
    }
  },
})

const editedWallet = ref<{ id?: string; name: string } | null>(null)
const showModal = computed({
  get: () => editedWallet.value !== null,
  set: (open) => {
    if (!open) {
      editedWallet.value = null
    }
  },
})

/**
 * Store a wallet and grant ourselves access to it, which claims it on the server (docs/architecture.md)
 */
async function createWallet(name: string) {
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.wallet)
      .values({ name, created: new Date() })
      .returning({ id: schema.wallet.id })
    await tx.insert(schema.walletAccess).values(claimWallet(created!.id))
  })
}

async function save() {
  const edited = editedWallet.value
  if (!edited || !session.value) {
    return
  }
  try {
    if (edited.id) {
      await db
        .update(schema.wallet)
        .set({ name: edited.name })
        .where(eq(schema.wallet.id, edited.id))
    } else {
      await createWallet(edited.name)
    }
    editedWallet.value = null
  } catch (e) {
    console.error('Failed to save wallet', e)
  }
}

/**
 * Grant a known user access, replacing the grant they already hold from us, since the server keeps one per user and wallet
 */
async function share() {
  const peer = peers.rows.value?.find((p) => p.userId === sharing.value?.userId)
  if (!sharing.value || !peer) {
    return
  }
  const { wallet, accessLevel } = sharing.value
  try {
    const grant = await shareWallet(wallet.id, peer, accessLevel)
    const [existing] = await db
      .select({ id: schema.walletAccess.id })
      .from(schema.walletAccess)
      .where(
        and(
          eq(schema.walletAccess.walletId, wallet.id),
          eq(schema.walletAccess.userId, peer.userId),
        ),
      )
    if (existing) {
      await db
        .update(schema.walletAccess)
        .set({ ...grant, deleted: false })
        .where(eq(schema.walletAccess.id, existing.id))
    } else {
      await db.insert(schema.walletAccess).values(grant)
    }
    sharing.value = null
  } catch (e) {
    console.error(e)
    toast.add({
      title: 'Sharing failed',
      description: String(e),
      color: 'error',
      icon: 'i-material-symbols-error-outline',
    })
  }
}
</script>

<template>
  <main class="flex h-screen flex-col items-center">
    <h1 class="mt-12 mb-4 flex items-center text-3xl">
      <i class="material-icons mr-2">account_balance_wallet</i> Wallet
    </h1>
    <span class="mb-8 text-center">{{ $t('home.select-wallet') }}</span>
    <ul class="flex w-full flex-col gap-2 p-4 sm:w-2/3 md:w-1/2 lg:w-1/3">
      <li
        v-for="wallet of walletsWithAccess.rows.value"
        :key="wallet.id"
        class="nt-clickable flex rounded-md bg-zinc-100 transition-shadow hover:shadow-md dark:bg-zinc-900"
      >
        <RouterLink
          :to="`wallets/${wallet.id}`"
          class="nt-focus-ring w-0 grow truncate rounded-l-md p-4"
          >{{ wallet.name }}</RouterLink
        >
        <button
          class="material-icons nt-focus-ring p-4"
          @click="sharing = { wallet, accessLevel: 'read' }"
          :disabled="wallet.accessLevel !== 'write'"
        >
          share
        </button>
        <button
          class="material-icons nt-focus-ring p-4"
          @click="editedWallet = { id: wallet.id, name: wallet.name }"
          :disabled="wallet.accessLevel !== 'write'"
        >
          edit
        </button>
        <button
          class="material-icons nt-focus-ring rounded-r-md p-4"
          @click="deleteWallet(userId, wallet.id, wallet.accessLevel)"
        >
          delete
        </button>
      </li>
      <li>
        <button
          class="nt-button wallet-primary w-full first-letter:uppercase"
          :disabled="!session"
          @click="editedWallet = { name: '' }"
        >
          {{ $t('create.wallet') }}
        </button>
      </li>
    </ul>
    <div
      class="mt-auto mb-4 rounded-md bg-zinc-100 p-4 text-sm shadow-md dark:bg-zinc-900"
    >
      <template v-if="session">
        {{ status.live }} streams live, {{ status.pending }} changes waiting to
        upload
      </template>
      <template v-else>Not logged in, nothing syncs</template>
    </div>
    <UModal
      v-model:open="showModal"
      :title="editedWallet?.id ? 'Update Wallet' : 'Create Wallet'"
    >
      <template #body>
        <form v-if="editedWallet" class="flex gap-2" @submit.prevent="save">
          <UInput v-model="editedWallet.name" class="grow" autofocus />
          <UButton type="submit" :disabled="!editedWallet.name">Save</UButton>
        </form>
      </template>
    </UModal>
    <UModal v-model:open="showShare" :title="`Share ${sharing?.wallet.name}`">
      <template #body>
        <p v-if="!peers.rows.value?.length">
          Add someone to your known users with their greeting link first.
        </p>
        <form v-else-if="sharing" class="flex gap-2" @submit.prevent="share">
          <USelect
            v-model="sharing.userId"
            :items="
              peers.rows.value.map((p) => ({
                label: p.nickname,
                value: p.userId,
              }))
            "
            placeholder="Known user"
            class="grow"
          />
          <USelect
            v-model="sharing.accessLevel"
            :items="[
              { label: 'Can read', value: 'read' },
              { label: 'Can write', value: 'write' },
            ]"
          />
          <UButton type="submit" :disabled="!sharing.userId">Share</UButton>
        </form>
      </template>
    </UModal>
  </main>
</template>
