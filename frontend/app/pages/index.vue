<script setup lang="ts">
import { eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import type { AccessLevel } from '~/lib/crypto/grant'
import {
  claimWallet,
  hasDomainKey,
  issuedFor,
  latestPeers,
  lockedSession,
  session,
  shareWallet,
} from '~/lib/session'
import { deleteWallet, forkWallet } from '~/lib/wallet'

// issued grants too, so sharing again updates the grant the server already holds
definePageMeta({
  sync: ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
})

const localePath = useLocalePath()
const toast = useToast()
const { $sync, $rotation } = useNuxtApp()

// a locked session is unlocked in place, see layouts/default.vue
if (!session.value && !lockedSession.value) {
  await navigateTo(localePath('/login'))
}

const userId = (session.value ?? lockedSession.value)?.userId

/**
 * Why a wallet can't be used as usual
 */
enum WalletStatus {
  /**
   * Can be used
   */
  ok,
  /**
   * Currently being rotated by this session
   */
  rotating,
  /**
   * Its rotation was started on this device by a session that ended, such as by expiring, and waits to be continued
   */
  resumable,
  /**
   * Access was revoked. either:
   * - intentionally by the owner
   * - the owner deleted the wallet
   * - the wallet cannot be found on the server
   */
  revoked,
  /**
   * Currently being rotated by another session
   */
  rotatingElsewhere,
  /**
   * Its grant is held but doesn't verify, so we have no domain key. Either:
   * - its owner changed their password, and we have to verify their new keys
   * - its owner isn't a known user yet, and we have to verify them
   * - we changed our password, and its owner has to verify our new keys and share it again
   * - the server tampered with the grant
   */
  unreadable,
}

const STATUS_TEXT: Record<WalletStatus, string> = {
  [WalletStatus.ok]: '',
  [WalletStatus.rotating]: 'Rotating its key',
  [WalletStatus.resumable]:
    'Its key rotation was started by a session that ended, continue it to unlock the wallet',
  [WalletStatus.revoked]: 'Your access was revoked, or its owner left it',
  [WalletStatus.rotatingElsewhere]: 'Its owner is rotating its key',
  [WalletStatus.unreadable]:
    "Can't be read until you verify its owner's keys with a greeting link from them, or they share it with you again",
}

interface WalletItem {
  wallet: schema.Wallet
  held: schema.WalletGrant
  owner: boolean
  /**
   * The grants we issued to others on it
   */
  issued: schema.WalletGrant[]
  status: WalletStatus
}

const wallets = liveIncrementalQuery(
  db
    .select()
    .from(schema.wallets)
    .where(not(schema.wallets.deleted))
    .orderBy(schema.wallets.created),
  schema.wallets.id,
)
const grants = liveIncrementalQuery(
  db.select().from(schema.walletGrants),
  schema.walletGrants.id,
)
const knownUsers = liveIncrementalQuery(
  db.select().from(schema.knownUsers),
  schema.knownUsers.id,
)
const peers = computed(() =>
  [...latestPeers(knownUsers.rows.value ?? []).values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname),
  ),
)

const items = computed<WalletItem[]>(() => {
  const all = grants.rows.value ?? []
  return (wallets.rows.value ?? []).flatMap((wallet) => {
    const held = all.find(
      (g) => g.walletId === wallet.id && g.userId === userId,
    )
    if (!held) {
      return []
    }
    let status = WalletStatus.ok
    if ($rotation.status.stuck.includes(wallet.id)) {
      status = WalletStatus.resumable
    } else if ($rotation.status.rotating.includes(wallet.id)) {
      status = WalletStatus.rotating
    } else if (held.deleted) {
      status = WalletStatus.revoked
    } else if ($sync.status.locked.includes(wallet.id)) {
      status = WalletStatus.rotatingElsewhere
    } else if (!hasDomainKey(wallet.id)) {
      status = WalletStatus.unreadable
    }
    return [
      {
        wallet,
        held,
        owner: held.grantedBy === userId && !held.deleted,
        issued: all.filter(
          (g) =>
            g.walletId === wallet.id &&
            g.grantedBy === userId &&
            g.userId !== userId &&
            !g.deleted,
        ),
        status,
      },
    ]
  })
})

function nickname(peerId: string) {
  return peers.value.find((p) => p.userId === peerId)?.nickname ?? peerId
}

function failed(title: string, e: unknown) {
  console.error(e)
  toast.add({
    title,
    description: String(e),
    color: 'error',
    icon: 'i-material-symbols-error-outline',
  })
}

const sharing = ref<{
  item: WalletItem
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
 * Store a wallet and grant ourselves access to it, which claims it on the server
 */
async function createWallet(name: string) {
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(schema.wallets)
      .values({ name, created: new Date() })
      .returning({ id: schema.wallets.id })
    await tx.insert(schema.walletGrants).values(claimWallet(created!.id))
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
        .update(schema.wallets)
        .set({ name: edited.name })
        .where(eq(schema.wallets.id, edited.id))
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
 *
 * If that known user has changed their password since it was last shared, also rotates the domain key of the wallet. The key of a wallet shared with a user who changes their password or shouldn't have access anymore should always be rotated (docs/security-whitepaper.md, Section 5.4). This function does it autmatically for the case where we want to share it again with them under their new keys
 */
async function share() {
  const peer = peers.value.find((p) => p.userId === sharing.value?.userId)
  if (!sharing.value || !peer) {
    return
  }
  const { item, accessLevel } = sharing.value
  try {
    const grant = await shareWallet(item.held, peer, accessLevel)
    const existing = grants.rows.value?.find(
      (g) => g.walletId === item.wallet.id && g.userId === peer.userId,
    )
    if (existing) {
      await db
        .update(schema.walletGrants)
        .set({ ...grant, deleted: false })
        .where(eq(schema.walletGrants.id, existing.id))
    } else {
      await db.insert(schema.walletGrants).values(grant)
    }
    sharing.value = null
    if (existing && !issuedFor(existing, peer)) {
      await $rotation.rotate(item.wallet.id)
    }
  } catch (e) {
    failed('Sharing failed', e)
  }
}

/**
 * Drop a grant and rotate the wallet's key, once the owner confirmed who keeps access (docs/security-whitepaper.md, Section 8.3)
 */
async function revoke(item: WalletItem, grant: schema.WalletGrant) {
  const remaining = [
    'you',
    ...item.issued
      .filter((g) => g.id !== grant.id)
      .map((g) => nickname(g.userId)),
  ]
  // TODO: security risk: in the final UI, we will show the full list, where the user can choose to unselect other users, and where the known user's version and date are clearly visible
  // because this is where the server could attempt to replay an old known user (in practice remove the more recent known user so an older one becomes the latest version) for which they know the keys, and gain access while we are revoking another user
  if (
    !confirm(
      `Revoking ${nickname(grant.userId)} gives ${item.wallet.name} a new key. Afterwards, only ${remaining.join(', ')} can read it. Continue?`,
    )
  ) {
    return
  }
  try {
    await db
      .update(schema.walletGrants)
      .set({ deleted: true })
      .where(eq(schema.walletGrants.id, grant.id))
    sharing.value = null
    await $rotation.rotate(item.wallet.id)
  } catch (e) {
    failed('Revoking failed', e)
  }
}

/**
 * Take the rotation flag over from the session that started the rotation on this device (docs/security-whitepaper.md, Section 8.3)
 */
async function continueRotation(item: WalletItem) {
  if (
    !confirm(
      `The key rotation of ${item.wallet.name} was started on this device by a session that has since ended, and its data waits here. Only continue if you started it on this device. If another device is rotating it right now, continuing here stalls that rotation. Continue?`,
    )
  ) {
    return
  }
  try {
    await $rotation.takeOver(item.wallet.id)
  } catch (e) {
    failed('Continuing the rotation failed', e)
  }
}

async function fork(item: WalletItem) {
  try {
    await forkWallet(item.wallet.id, `${item.wallet.name} (fork)`)
  } catch (e) {
    failed('Forking failed', e)
  }
}

async function remove(item: WalletItem) {
  // TODO: final UI: explain that everyone who has a copy can decide to keep it and there is nothing we can do about it. they won't get further changes from now on
  if (
    item.owner &&
    !confirm(`Delete ${item.wallet.name} for everyone you shared it with?`)
  ) {
    return
  }
  // TODO: final UI: if you are not the owner, explain that you are only removing your personnal access to it, which could get granted to you again
  try {
    await deleteWallet(item.held)
  } catch (e) {
    failed('Deleting failed', e)
  }
}
</script>

<template>
  <main class="flex h-screen flex-col items-center">
    <h1 class="mt-12 mb-4 flex items-center text-3xl">
      <i class="material-icons mr-2">account_balance_wallet</i> Wallet
    </h1>
    <span class="mb-8 text-center">{{ $t('home.select-wallet') }}</span>
    <ul class="flex w-full flex-col gap-2 p-4">
      <li
        v-for="item of items"
        :key="item.wallet.id"
        class="nt-clickable flex rounded-md bg-zinc-100 transition-shadow hover:shadow-md dark:bg-zinc-900"
      >
        <RouterLink
          :to="`wallets/${item.wallet.id}`"
          class="nt-focus-ring flex w-0 grow flex-col rounded-l-md p-4"
        >
          <span class="truncate">{{ item.wallet.name }}</span>
          <span
            v-if="item.status !== WalletStatus.ok"
            class="text-sm text-zinc-500"
          >
            {{ STATUS_TEXT[item.status] }}
          </span>
        </RouterLink>
        <button
          v-if="item.status === WalletStatus.resumable"
          class="material-icons nt-focus-ring p-4"
          title="Continue the rotation"
          @click="continueRotation(item)"
        >
          lock_reset
        </button>
        <button
          class="material-icons nt-focus-ring p-4"
          title="Share"
          @click="sharing = { item, accessLevel: 'read' }"
          :disabled="!item.owner || item.status !== WalletStatus.ok"
        >
          share
        </button>
        <button
          class="material-icons nt-focus-ring p-4"
          title="Rename"
          @click="editedWallet = { id: item.wallet.id, name: item.wallet.name }"
          :disabled="
            item.held.accessLevel !== 'write' || item.status !== WalletStatus.ok
          "
        >
          edit
        </button>
        <button
          class="material-icons nt-focus-ring p-4"
          title="Fork"
          @click="fork(item)"
          :disabled="!session"
        >
          fork_right
        </button>
        <button
          class="material-icons nt-focus-ring rounded-r-md p-4"
          :title="item.owner ? 'Delete' : 'Leave'"
          @click="remove(item)"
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
        {{ $sync.status.live }} streams live, {{ $sync.status.pending }} changes
        waiting to upload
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
    <UModal
      v-model:open="showShare"
      :title="`Share ${sharing?.item.wallet.name}`"
    >
      <template #body>
        <div v-if="sharing" class="flex flex-col gap-4">
          <ul v-if="sharing.item.issued.length" class="flex flex-col gap-2">
            <li
              v-for="grant of sharing.item.issued"
              :key="grant.id"
              class="flex items-center gap-2"
            >
              <span class="grow truncate">
                {{ nickname(grant.userId) }}, can {{ grant.accessLevel }}
              </span>
              <UButton
                color="neutral"
                variant="ghost"
                @click="revoke(sharing.item, grant)"
              >
                Revoke
              </UButton>
            </li>
          </ul>
          <p v-if="!peers.length">
            Add someone to your known users with their greeting link first.
          </p>
          <form v-else class="flex gap-2" @submit.prevent="share">
            <USelect
              v-model="sharing.userId"
              :items="
                peers.map((p) => ({
                  label: `${p.nickname} (version ${p.version})`,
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
        </div>
      </template>
    </UModal>
  </main>
</template>
