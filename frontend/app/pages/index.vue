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
import { forkWallet } from '~/lib/wallet'
import {
  canModify,
  walletStatus,
  WalletStatus,
  type WalletFacts,
  type WalletItem,
} from '~/lib/walletStatus'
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
  [WalletStatus.unverified]: 'pages.index.status.unverified',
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
const rotationFlags = liveIncrementalQuery(
  db.select().from(schema.walletRotations),
  schema.walletRotations.walletId,
)
const flagged = computed(
  () => new Set((rotationFlags.rows.value ?? []).map((row) => row.walletId)),
)
const latest = computed(() => latestPeers(knownUsers.rows.value ?? []))
const peers = computed(() =>
  [...latest.value.values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname),
  ),
)

function factsOf(walletId: string, held?: schema.WalletGrant): WalletFacts {
  return {
    ready: Boolean(session.value) && $sync.status.keysReady,
    stuck: $rotation.status.stuck.includes(walletId),
    rotating: $rotation.status.rotating.includes(walletId),
    revoked: Boolean(held?.deleted),
    // the server says so on the wallets stream, or it refused one of the wallet's own streams before the row arrived
    rotatingElsewhere:
      flagged.value.has(walletId) || $sync.status.locked.includes(walletId),
    unverified: Boolean(unverifiedIssuer(walletId)),
    held: Boolean(held),
    hasKey: hasDomainKey(walletId),
  }
}

const items = computed<WalletItem[]>(() => {
  const all = grants.rows.value ?? []
  const stored = wallets.rows.value ?? []
  const item = (
    wallet: schema.Wallet,
    held: schema.WalletGrant | undefined,
    unopened: boolean,
  ): WalletItem => {
    const facts = factsOf(wallet.id, held)
    return {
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
      status: walletStatus(facts),
      facts,
    }
  }
  const shown = stored.map((wallet) =>
    item(
      wallet,
      all.find((g) => g.walletId === wallet.id && g.userId === userId.value),
      false,
    ),
  )
  // the row of a wallet we hold no key for can't be opened, so it isn't stored and is shown under a placeholder name
  // only once the key streams caught up, since a grant arriving before its issuer's known-users entry holds no key meanwhile
  const unopened = all
    .filter(
      (g) =>
        $sync.status.keysLive &&
        g.userId === userId.value &&
        !g.deleted &&
        !hasDomainKey(g.walletId) &&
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
    return t('pages.index.status.unverifiedKnown')
  }
  return t(STATUS_KEY[item.status])
}

function statusColor(status: WalletStatus) {
  switch (status) {
    case WalletStatus.ok:
      return 'bg-elevated'
    case WalletStatus.rotating:
    case WalletStatus.resumable:
    case WalletStatus.rotatingElsewhere:
      return 'bg-good'
    case WalletStatus.revoked:
      return 'bg-problem'
    case WalletStatus.unverified:
    case WalletStatus.unreadable:
      return 'bg-stale'
  }
}

function statusIcon(status: WalletStatus) {
  switch (status) {
    case WalletStatus.ok:
      return ''
    case WalletStatus.rotating:
    case WalletStatus.rotatingElsewhere:
      return 'material-symbols:arming-countdown-outline-rounded'
    case WalletStatus.resumable:
      return 'material-symbols:gpp-maybe-outline-rounded'
    case WalletStatus.revoked:
      return 'material-symbols:database-off-outline-rounded'
    case WalletStatus.unverified:
    case WalletStatus.unreadable:
      return 'material-symbols:warning-outline-rounded'
  }
}

function issuerName(item: WalletItem) {
  return latest.value.get(item.held?.grantedBy || '')?.nickname
}

function isRotating(status: WalletStatus) {
  return (
    status === WalletStatus.rotating ||
    status === WalletStatus.rotatingElsewhere
  )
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
        :class="`${statusColor(item.status)} relative rounded-md`"
      >
        <!-- stripes -->
        <div
          v-if="item.status !== WalletStatus.ok"
          :class="`stripes ${isRotating(item.status) ? 'stripes-scroll' : ''} absolute top-0 left-0 h-full w-full`"
        ></div>
        <!-- Name and options -->
        <div class="relative z-10 flex">
          <ULink
            :to="`wallets/${item.wallet.id}`"
            :disabled="item.unopened"
            class="text-default flex w-0 grow flex-col p-4"
          >
            <span class="truncate">{{ item.wallet.name }}</span>
          </ULink>
          <UBadge
            v-if="issuerName(item)"
            size="lg"
            color="secondary"
            variant="solid"
            :label="issuerName(item)!"
            class="self-center"
          />
          <!-- FIXME: this button isn't what was mocked up. But right now, rotations resume automatically, so it's never shown -->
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
            v-if="item.owner"
            color="neutral"
            variant="ghost"
            class="w-13 justify-center rounded-none"
            :title="$t('pages.index.actions.share')"
            @click="sharing = item"
            :disabled="!session || !canModify(item.facts)"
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
              !canModify(item.facts)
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
        </div>
        <!-- Notes -->
        <div
          v-if="item.status !== WalletStatus.ok"
          class="relative z-10 p-4 pt-0"
        >
          <UIcon :name="statusIcon(item.status)" class="mr-2" />
          <span> {{ statusText(item) }}</span>
        </div>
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
