<script setup lang="ts">
import * as schema from '~/db/schema'
import { session, unverifiedIssuer } from '~/lib/session'
import {
  forkWallet,
  keepWalletOffline,
  walletHasUnopenedRows,
} from '~/lib/wallet'
import { WALLET_TABLES } from '~/sync/registry'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

// issued grants too, so sharing again updates the grant the server already holds
definePageMeta({
  sync: ['wallets', 'wallet_grants_issued', 'wallet_grants_held'],
})

const { t } = useI18n()
const failed = useErrorToast()
const { $sync } = useNuxtApp()
const toast = useToast()

const { items, latest, peers, keptOffline, queries } = useWalletItems(
  t('pages.index.sharedWallet'),
)
// the sync list from definePageMeta plus known users: a shared wallet's row is only listed once its issuer's entry is stored, and its badge names them
const loading = useFirstSync(
  ['wallets', 'wallet_grants_held', 'known_users'],
  queries.wallets,
  queries.grants,
  queries.knownUsers,
)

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
 * Whether the issuer we have to verify is a known user whose keys changed, rather than someone we never verified
 */
function unverifiedIssuerKnown(item: WalletItem) {
  return latest.value.has(unverifiedIssuer(item.wallet.id) ?? '')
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
        v-if="loading && items.length === 0"
        class="bg-elevated flex animate-pulse items-center rounded-md"
      >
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

      <li
        v-if="!loading && items.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">No wallets yet. Create your first one!</p>
      </li>
      <WalletEntry
        v-for="item of items"
        :key="item.wallet.id"
        :item="item"
        :issuer-name="issuerName(item)"
        :unverified-issuer-known="unverifiedIssuerKnown(item)"
        :kept-offline="keptOffline.has(item.wallet.id)"
        :forking="forking === item.wallet.id"
        :busy="forking !== null"
        @offline="setOffline(item, $event)"
        @continue-rotation="continuing = item"
        @share="sharing = item"
        @rename="editing = item.wallet"
        @fork="fork(item)"
        @delete="deleting = item"
      />
    </ul>
    <UTooltip arrow :text="$t('pages.index.createTooltip')">
      <UButton block @click="creating = true" class="my-6">{{
        $t('pages.index.create')
      }}</UButton>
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
