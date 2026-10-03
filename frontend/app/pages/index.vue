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
import {
  forkWallet,
  keepWalletOffline,
  walletHasUnopenedRows,
} from '~/lib/wallet'
import { WALLET_TABLES } from '~/sync/registry'
import { canModify, type WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

// issued grants too, so sharing again updates the grant the server already holds
definePageMeta({
  sync: ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
})

const { t } = useI18n()
const failed = useErrorToast()
const { $sync, $rotation } = useNuxtApp()
const toast = useToast()

const userId = computed(() => (session.value ?? lockedSession.value)?.userId)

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
const offline = liveIncrementalQuery(
  db.select().from(schema.offlineWallets),
  schema.offlineWallets.walletId,
)
// the sync list from definePageMeta plus known users: a shared wallet's row is only listed once its issuer's entry is stored, and its badge names them
const loading = useFirstSync(
  ['wallets', 'wallet_grants_held', 'known_users'],
  wallets,
  grants,
  knownUsers,
)
const flagged = computed(
  () => new Set((rotationFlags.rows.value ?? []).map((row) => row.walletId)),
)
const keptOffline = computed(
  () => new Set((offline.rows.value ?? []).map((row) => row.walletId)),
)
const latest = computed(() => latestPeers(knownUsers.rows.value ?? []))
const peers = computed(() =>
  [...latest.value.values()].sort((a, b) =>
    a.nickname.localeCompare(b.nickname),
  ),
)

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
    issued: all.filter(
      (g) =>
        g.walletId === wallet.id &&
        g.grantedBy === userId.value &&
        g.userId !== userId.value &&
        !g.deleted,
    ),
    // a wallet created without an account has no grant at all, and we own that one too
    owner: !held || (held.grantedBy === userId.value && !held.deleted),
    canWrite: (held?.accessLevel ?? 'write') === 'write',
    ready: Boolean(session.value) && $sync.status.complete.domainKeys,
    stuck: $rotation.status.stuck.includes(wallet.id),
    rotatingHere: $rotation.status.rotating.includes(wallet.id),
    revoked: Boolean(held?.deleted),
    // the sync engine stored a rotation flag for this wallet (also happens when the current session is rotating), or the stream got locked because another session is rotating
    // both cases are checked, as the server flag could arrive after we tried modifying the wallet
    rotating:
      flagged.value.has(wallet.id) || $sync.status.locked.includes(wallet.id),
    unverified: Boolean(unverifiedIssuer(wallet.id)),
    hasKey: hasDomainKey(wallet.id),
  })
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
        $sync.status.complete.grantIssuers &&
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

/**
 * What the row of a wallet that can't be used as usual shows
 */
interface Note {
  text: string
  icon: string
  color: string
  /**
   * Scroll the stripes, which says something is running rather than waiting
   */
  scroll?: boolean
}

/**
 * The note to show on `item`, or none when it can be used as usual
 *
 * A rotation this session runs wins over the flag the server publishes for it, so the session running it sees its own progress rather than `rotating`
 *
 * Verifying the issuer of a grant, and holding no key at all, win over a rotation someone else is running: both tell the user something they can act on and that stays true once the rotation ends, while the rotation tells them only to wait
 */
function note(item: WalletItem): Note | null {
  // nothing is known about a wallet until the session is open and the stored grants are unwrapped, so we show no note meanwhile
  if (!item.ready) {
    return null
  }
  if (item.stuck) {
    return {
      text: t('pages.index.status.stuck'),
      icon: 'material-symbols:gpp-maybe-outline-rounded',
      color: 'bg-good',
    }
  }
  if (item.rotatingHere) {
    return {
      text: t('pages.index.status.rotatingHere'),
      icon: 'material-symbols:arming-countdown-outline-rounded',
      color: 'bg-good',
      scroll: true,
    }
  }
  if (item.revoked) {
    return {
      text: t('pages.index.status.revoked'),
      icon: 'material-symbols:database-off-outline-rounded',
      color: 'bg-problem',
    }
  }
  if (item.unverified) {
    // the issuer is a known user whose keys changed, rather than someone we never verified
    const known = latest.value.has(unverifiedIssuer(item.wallet.id) ?? '')
    return {
      text: t(
        known
          ? 'pages.index.status.unverifiedKnown'
          : 'pages.index.status.unverified',
      ),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'bg-stale',
    }
  }
  if (item.held && !item.hasKey) {
    return {
      text: t('pages.index.status.unreadable'),
      icon: 'material-symbols:warning-outline-rounded',
      color: 'bg-stale',
    }
  }
  // checked after rotatingHere, as both will be true if the current session is rotating, and we want the other message in that case
  if (item.rotating) {
    return {
      text: t('pages.index.status.rotating'),
      icon: 'material-symbols:arming-countdown-outline-rounded',
      color: 'bg-good',
      scroll: true,
    }
  }
  return null
}

// only a trusted device keeps a wallet available offline, since an untrusted one clears its database when its tab closes
const trusted = computed(() => session.value?.trusted === true)

async function setOffline(item: WalletItem, keep: boolean) {
  try {
    await keepWalletOffline(item.wallet.id, keep)
    toast.add({
      title: t(
        keep ? 'pages.index.offlineSuccess' : 'pages.index.notOfflineSuccess',
        { name: item.wallet.name },
      ),
      color: 'success',
    })
  } catch (e) {
    failed(t('pages.index.offlineFailed'), e)
  }
}

function issuerName(item: WalletItem) {
  return latest.value.get(item.held?.grantedBy || '')?.nickname
}

/**
 * Each wallet with its note worked out once, rather than on every use in the template
 */
const rows = computed(() =>
  items.value.map((item) => ({ item, note: note(item) })),
)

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
// the wallet this device can't finish downloading, for which forking is offered anyway
const incomplete = ref<WalletItem | null>(null)

function startRevoke(grant: schema.WalletGrant) {
  if (sharing.value) {
    revoking.value = { item: sharing.value, grant }
  }
}

/**
 * Whether the server can still complete what this device holds of the wallet, which forking needs it to do unless the wallet is already kept available offline
 *
 * Once access is revoked nothing can be downloaded any more, and a wallet we hold no key for was never readable, so in both cases what is stored here is all there will ever be. A wallet whose issuer we have to verify downloads rows we can't open, which is no better. The streams of a wallet another session is rotating are refused until it ends, and so are those of one whose rotation this device left behind in a session that ended
 */
function canDownload(item: WalletItem): boolean {
  return Boolean(
    session.value &&
    $sync.status.online &&
    !item.revoked &&
    !item.unopened &&
    item.hasKey &&
    !item.unverified &&
    !item.stuck &&
    (!item.rotating || item.rotatingHere),
  )
}

/**
 * Copy a wallet, with every row of it this device can get first
 *
 * A fork holds what the device holds, so rows missing here are missing from the fork. The wallet's streams are held open until each has caught up, which returns at once for a wallet kept available offline. When they can't be, the user is warned and decides
 */
async function fork(item: WalletItem) {
  if (forking.value) {
    return
  }
  forking.value = item.wallet.id
  // make sure we draw the fork button as loading before we start doing the work
  await runAfterRedraw()
  try {
    if (!keptOffline.value.has(item.wallet.id)) {
      if (!canDownload(item)) {
        incomplete.value = item
        return
      }
      try {
        await $sync.settle(WALLET_TABLES, [item.wallet.id])
      } catch (e) {
        console.warn(
          `Could not download the whole of wallet ${item.wallet.id} before forking it`,
          e,
        )
        incomplete.value = item
        return
      }
      // a row the streams delivered that we couldn't open is kept apart from the wallet's tables, so the fork would miss it whatever the streams downloaded
      if (await walletHasUnopenedRows(item.wallet.id)) {
        incomplete.value = item
        return
      }
    }
    await copy(item)
  } finally {
    forking.value = null
  }
}

/**
 * Copy the wallet as this device holds it, however complete that is
 */
async function copy(item: WalletItem) {
  if (forking.value && forking.value !== item.wallet.id) {
    return
  }
  forking.value = item.wallet.id
  await runAfterRedraw()
  try {
    await forkWallet(
      item.wallet.id,
      t('pages.index.forkName', { name: item.wallet.name }),
    )
    incomplete.value = null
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
        v-if="!loading"
        v-for="{ item, note } of rows"
        :key="item.wallet.id"
        :class="`${note?.color ?? 'bg-elevated'} relative rounded-md`"
      >
        <!-- stripes -->
        <div
          v-if="note"
          :class="`stripes ${note.scroll ? 'stripes-scroll' : ''} absolute top-0 left-0 h-full w-full`"
        ></div>
        <!-- Name and options -->
        <div class="relative z-10 flex">
          <UTooltip
            arrow
            :text="
              item.unopened
                ? $t('pages.index.actions.openUnopened')
                : $t('pages.index.actions.open')
            "
          >
            <ULink
              :to="`wallets/${item.wallet.id}`"
              :disabled="item.unopened"
              class="text-default flex w-0 grow flex-col p-4"
            >
              <span class="truncate">{{ item.wallet.name }}</span>
            </ULink>
          </UTooltip>
          <UTooltip
            arrow
            v-if="trusted"
            :text="$t('pages.index.actions.offline')"
          >
            <UButton
              :disabled="item.unopened || item.revoked"
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none"
              @click="setOffline(item, !keptOffline.has(item.wallet.id))"
            >
              <UIcon
                :class="`${keptOffline.has(item.wallet.id) ? 'text-primary' : ''} text-xl`"
                name="tabler:cloud-down"
              />
            </UButton>
          </UTooltip>
          <UTooltip
            arrow
            v-if="issuerName(item)"
            :text="
              $t('pages.index.issuerTooltip', { nickname: issuerName(item) })
            "
          >
            <UBadge
              size="lg"
              color="secondary"
              variant="solid"
              :label="issuerName(item)!"
              class="self-center"
            />
          </UTooltip>
          <!-- FIXME: this button isn't what was mocked up. But right now, rotations resume automatically, so it's never shown -->
          <UTooltip
            arrow
            v-if="item.stuck"
            :text="$t('pages.index.actions.continueRotation')"
          >
            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none"
              @click="continuing = item"
            >
              <UIcon name="material-symbols:lock-reset-rounded" />
            </UButton>
          </UTooltip>
          <!-- The share button is simply not shown when using without account -->
          <UTooltip
            arrow
            v-if="item.owner && session"
            :text="$t('general.share')"
          >
            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none"
              @click="sharing = item"
              :disabled="!canModify(item)"
            >
              <UIcon name="material-symbols:share-outline" />
            </UButton>
          </UTooltip>
          <UTooltip arrow :text="$t('pages.index.actions.rename')">
            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none"
              @click="editing = item.wallet"
              :disabled="!item.canWrite || item.unopened || !canModify(item)"
            >
              <UIcon name="material-symbols:edit-outline-rounded" />
            </UButton>
          </UTooltip>
          <UTooltip arrow :text="$t('pages.index.actions.fork')">
            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none"
              :loading="forking === item.wallet.id"
              :disabled="forking !== null || item.unopened"
              @click="fork(item)"
            >
              <UIcon
                v-if="forking !== item.wallet.id"
                name="material-symbols:content-copy-outline-rounded"
              />
            </UButton>
          </UTooltip>
          <UTooltip
            arrow
            :text="item.owner ? $t('general.delete') : $t('general.leave')"
          >
            <UButton
              color="neutral"
              variant="ghost"
              class="w-13 justify-center rounded-none rounded-r-md"
              @click="deleting = item"
            >
              <UIcon name="material-symbols:delete-outline-rounded" />
            </UButton>
          </UTooltip>
        </div>
        <!-- Notes -->
        <div v-if="note" class="relative z-10 p-4 pt-0">
          <UIcon :name="note.icon" class="mr-2" />
          <span> {{ note.text }}</span>
        </div>
      </li>
      <li v-else class="bg-elevated flex animate-pulse items-center rounded-md">
        <div class="my-2 mr-auto ml-4 flex h-10 items-center justify-center">
          <div class="bg-muted h-4 w-24 rounded-full"></div>
        </div>

        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
        <div class="mx-4 my-2 flex h-10 w-5 items-center justify-center">
          <div class="bg-muted size-4 rounded-xs"></div>
        </div>
      </li>
    </ul>
    <UTooltip arrow :text="$t('pages.index.createTooltip')">
      <UButton
        leading-icon="material-symbols:new-window-rounded"
        block
        @click="creating = true"
        class="my-6"
        >{{ $t('pages.index.create') }}</UButton
      >
    </UTooltip>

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
  <WalletForkModal
    v-model="incomplete"
    :busy="forking !== null"
    @confirm="copy"
  />
  <WalletContinueRotationModal v-model="continuing" />
</template>
