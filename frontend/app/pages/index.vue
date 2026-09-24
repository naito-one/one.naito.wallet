<script setup lang="ts">
import { not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import {
  hasDomainKey,
  latestPeers,
  lockedSession,
  session,
  unverifiedIssuer,
} from '~/lib/session'
import { forkWallet, WalletStatus, type WalletItem } from '~/lib/wallet'
import { runAfterRedraw } from '~/utils'

// issued grants too, so sharing again updates the grant the server already holds
definePageMeta({
  sync: ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
})

const { t } = useI18n()
const failed = useErrorToast()
const { $sync, $rotation } = useNuxtApp()

const userId = computed(() => (session.value ?? lockedSession.value)?.userId)

const STATUS_KEY: Record<WalletStatus, string> = {
  [WalletStatus.ok]: '',
  [WalletStatus.rotating]: 'pages.index.status.rotating',
  [WalletStatus.resumable]: 'pages.index.status.resumable',
  [WalletStatus.revoked]: 'pages.index.status.revoked',
  [WalletStatus.rotatingElsewhere]: 'pages.index.status.rotatingElsewhere',
  [WalletStatus.unverified]: 'pages.index.status.unverifiedSharer',
  [WalletStatus.unreadable]: 'pages.index.status.unreadable',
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
const latest = computed(() => latestPeers(knownUsers.rows.value ?? []))
const peers = computed(() =>
  [...latest.value.values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname),
  ),
)

function statusOf(walletId: string, held?: schema.WalletGrant) {
  // all status is related to online features. don't bother if we are not logged in.
  // also takes care of a locked session, so wallets don't appear as "unreadable" in the background
  // and waits for the stored grants to be unwrapped, since until then no wallet has a domain key
  if (!session.value || !$sync.status.keysReady) {
    return WalletStatus.ok
  }
  if ($rotation.status.stuck.includes(walletId)) {
    return WalletStatus.resumable
  }
  if ($rotation.status.rotating.includes(walletId)) {
    return WalletStatus.rotating
  }
  if (held?.deleted) {
    return WalletStatus.revoked
  }
  if ($sync.status.locked.includes(walletId)) {
    return WalletStatus.rotatingElsewhere
  }
  if (unverifiedIssuer(walletId)) {
    return WalletStatus.unverified
  }
  // an unclaimed wallet has no key either, but it is readable here, where its rows are stored in plaintext
  if (held && !hasDomainKey(walletId)) {
    return WalletStatus.unreadable
  }
  return WalletStatus.ok
}

const items = computed<WalletItem[]>(() => {
  const all = grants.rows.value ?? []
  const stored = wallets.rows.value ?? []
  const item = (
    wallet: schema.Wallet,
    held: schema.WalletGrant | undefined,
    unopened: boolean,
  ): WalletItem => ({
    wallet,
    unopened,
    held,
    owner: !held || (held.grantedBy === userId.value && !held.deleted),
    issued: all.filter(
      (g) =>
        g.walletId === wallet.id &&
        g.grantedBy === userId.value &&
        g.userId !== userId.value &&
        !g.deleted,
    ),
    status: statusOf(wallet.id, held),
  })
  const shown = stored.map((wallet) =>
    item(
      wallet,
      all.find((g) => g.walletId === wallet.id && g.userId === userId.value),
      false,
    ),
  )
  // the row of a wallet shared by someone we haven't verified can't be opened, so it isn't stored and is shown under a placeholder name
  // only once the key streams caught up, since a grant arriving before its issuer's known-users entry is marked meanwhile
  const unopened = all
    .filter(
      (g) =>
        $sync.status.keysLive &&
        g.userId === userId.value &&
        !g.deleted &&
        unverifiedIssuer(g.walletId) &&
        !stored.some((wallet) => wallet.id === g.walletId),
    )
    .map((held) =>
      item(
        {
          id: held.walletId,
          name: t('pages.index.sharedWallet'),
          created: held.grantedAt,
          opTime: held.opTime,
          deleted: false,
        },
        held,
        true,
      ),
    )
  return [...shown, ...unopened]
})

function statusText(item: WalletItem) {
  const issuer = latest.value.get(unverifiedIssuer(item.wallet.id) ?? '')
  if (item.status === WalletStatus.unverified && issuer) {
    return t('pages.index.status.unverifiedOwner', { name: issuer.nickname })
  }
  return t(STATUS_KEY[item.status])
}

const creating = ref(false)
const editing = ref<schema.Wallet | null>(null)
const sharing = ref<WalletItem | null>(null)
const revoking = ref<{
  item: WalletItem
  grant: schema.WalletGrant
} | null>(null)
const deleting = ref<WalletItem | null>(null)
const continuing = ref<WalletItem | null>(null)
// the wallet being copied, so its button stays disabled until the copy is stored
const forking = ref<string | null>(null)

function startRevoke(grant: schema.WalletGrant) {
  if (sharing.value) {
    revoking.value = { item: sharing.value, grant }
  }
}

async function fork(item: WalletItem) {
  if (forking.value) {
    return
  }
  forking.value = item.wallet.id
  // make sure we draw the fork button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await forkWallet(
      item.wallet.id,
      t('pages.index.forkName', { name: item.wallet.name }),
    )
  } catch (e) {
    failed(t('pages.index.forkFailed'), e)
  } finally {
    forking.value = null
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-7 pt-16 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <div class="text-highlighted flex items-center gap-2">
      <Icon
        name="material-symbols:account-balance-wallet-outline"
        class="text-4xl"
      />
      <h1 class="text-3xl font-medium">{{ $t('nuxtSiteConfig.name') }}</h1>
    </div>
    <h2 class="text-muted mt-2 text-center text-lg">
      {{ $t('nuxtSiteConfig.description') }}
    </h2>

    <ul class="mt-8 flex w-full flex-col gap-2">
      <li
        v-for="item of items"
        :key="item.wallet.id"
        class="bg-elevated flex rounded-md"
      >
        <ULink
          :to="`wallets/${item.wallet.id}`"
          :disabled="item.unopened"
          class="text-default flex w-0 grow flex-col rounded-l-md p-4"
        >
          <span class="truncate">{{ item.wallet.name }}</span>
          <span
            v-if="item.status !== WalletStatus.ok"
            class="text-sm text-zinc-500"
          >
            {{ statusText(item) }}
          </span>
        </ULink>
        <UButton
          v-if="item.status === WalletStatus.resumable"
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none"
          :title="$t('pages.index.actions.continueRotation')"
          @click="continuing = item"
        >
          <UIcon name="material-symbols:lock-reset-rounded" />
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none"
          :title="$t('pages.index.actions.share')"
          @click="sharing = item"
          :disabled="
            !session ||
            !item.owner ||
            item.unopened ||
            item.status !== WalletStatus.ok
          "
        >
          <UIcon name="material-symbols:share-outline" />
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none"
          :title="$t('pages.index.actions.rename')"
          @click="editing = item.wallet"
          :disabled="
            (item.held?.accessLevel ?? 'write') !== 'write' ||
            item.unopened ||
            item.status !== WalletStatus.ok
          "
        >
          <UIcon name="material-symbols:edit-outline-rounded" />
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none"
          :title="$t('pages.index.actions.fork')"
          :loading="forking === item.wallet.id"
          :disabled="forking !== null || item.unopened"
          @click="fork(item)"
        >
          <UIcon
            v-if="forking !== item.wallet.id"
            name="material-symbols:content-copy-outline-rounded"
          />
        </UButton>
        <UButton
          color="neutral"
          variant="ghost"
          class="w-13 justify-center rounded-none rounded-r-md"
          :title="
            item.owner
              ? $t('pages.index.actions.delete')
              : $t('pages.index.actions.leave')
          "
          @click="deleting = item"
        >
          <UIcon name="material-symbols:delete-outline-rounded" />
        </UButton>
      </li>
    </ul>
    <UButton
      leading-icon="material-symbols:new-window-rounded"
      block
      @click="creating = true"
      class="my-6"
      >{{ $t('pages.index.create') }}</UButton
    >

    <AlertUsingOffline class="mt-auto" />
  </div>
  <WalletCreateModal v-model:open="creating" />
  <WalletEditModal v-model="editing" />
  <WalletShareModal v-model="sharing" :peers="peers" @revoke="startRevoke" />
  <WalletRevokeModal
    v-model="revoking"
    :peers="peers"
    @revoked="sharing = null"
  />
  <WalletDeleteModal v-model="deleting" />
  <WalletContinueRotationModal v-model="continuing" />
</template>
