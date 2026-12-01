<script setup lang="ts">
import * as schema from '~/db/schema'
import { unverifiedIssuer } from '~/lib/keyring'
import { forkWallet, keepWalletOffline } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()
const { completeWallet } = useWalletCompletion()

const { items, latest, peers, keptOffline, queries } = useWalletItems(
  t('pages.index.sharedWallet'),
)
// known users too, because a shared wallet is only listed once its issuer's entry is stored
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
 * Whether the unverified issuer is a known user whose keys changed
 */
function unverifiedIssuerKnown(item: WalletItem) {
  return latest.value.has(unverifiedIssuer(item.wallet.id) ?? '')
}

const creating = ref(false)
const editing = ref<schema.Wallet | null>(null)
const sharing = ref<WalletItem | null>(null)
const access = ref<
  | { item: WalletItem; revoking: schema.WalletGrant }
  | { item: WalletItem; sharing: schema.KeptGrant }
  | null
>(null)
const deleting = ref<WalletItem | null>(null)
const exporting = ref<WalletItem | null>(null)
const takingOver = ref<WalletItem | null>(null)
// id of the wallet being copied
const forking = ref<string | null>(null)
// the wallet we couldn't fully download, whose fork the user has to confirm
const incomplete = ref<WalletItem | null>(null)

function startRevoke(grant: schema.WalletGrant) {
  if (sharing.value) {
    access.value = { item: sharing.value, revoking: grant }
  }
}

function startShareAgain(grant: schema.KeptGrant) {
  if (sharing.value) {
    access.value = { item: sharing.value, sharing: grant }
  }
}

/**
 * Download every row of a wallet, then copy it
 *
 * A fork only holds the rows this device has. If we can't download them all, the user is warned and decides
 */
async function fork(item: WalletItem) {
  if (forking.value) {
    return
  }
  forking.value = item.wallet.id
  // make sure we draw the fork button as loading before we start doing the work
  await runAfterRedraw()
  try {
    if (
      !keptOffline.value.has(item.wallet.id) &&
      !(await completeWallet(item))
    ) {
      incomplete.value = item
      return
    }
    await copy(item)
  } finally {
    forking.value = null
  }
}

/**
 * Copy the wallet with the rows this device has, even if some are missing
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
    <div class="flex items-center gap-2">
      <h1 class="font-logo text-7xl">naito wallet</h1>
    </div>
    <h2 class="text-muted mt-2 text-center text-lg">
      {{ $t('nuxtSiteConfig.description') }}
    </h2>

    <ul class="mt-8 flex w-full flex-col gap-2">
      <li
        v-if="!items || (loading && items.length === 0)"
        class="bg-elevated flex animate-pulse items-center rounded-md"
      >
        <div class="my-2 ms-4 me-auto flex h-10 items-center justify-center">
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
        v-if="!loading && items?.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">{{ $t('pages.index.empty') }}</p>
      </li>
      <WalletEntry
        v-for="item of items ?? []"
        :key="item.wallet.id"
        :item="item"
        :issuer-name="issuerName(item)"
        :unverified-issuer-known="unverifiedIssuerKnown(item)"
        :kept-offline="keptOffline.has(item.wallet.id)"
        :forking="forking === item.wallet.id"
        :busy="forking !== null"
        @offline="setOffline(item, $event)"
        @take-over-rotation="takingOver = item"
        @share="sharing = item"
        @rename="editing = item.wallet"
        @fork="fork(item)"
        @export="exporting = item"
        @delete="deleting = item"
      />
    </ul>
    <UTooltip arrow :text="$t('pages.index.createTooltip')">
      <UButton block @click="creating = true" class="my-6">{{
        $t('general.createWallet')
      }}</UButton>
    </UTooltip>
    <p class="noscript-only text-muted mb-6 text-center">
      {{ $t('general.noScript') }}
    </p>

    <!-- it depends on the session. prerendered at build time, it would flash for every logged-in user -->
    <ClientOnly>
      <AlertUsingOffline class="mt-auto" />
    </ClientOnly>
  </div>
  <!-- these need the sync engine. a page prerendered at build time has none, and the modals start closed anyway -->
  <ClientOnly>
    <WalletCreateModal v-model:open="creating" />
    <WalletEditModal v-model="editing" />
    <WalletShareModal
      v-model="sharing"
      :peers="peers"
      @revoke="startRevoke"
      @share-again="startShareAgain"
    />
    <WalletAccessModal
      v-model="access"
      :peers="peers"
      @confirmed="sharing = null"
    />
    <WalletDeleteModal v-model="deleting" />
    <WalletExportModal
      v-model="exporting"
      :kept-offline="exporting ? keptOffline.has(exporting.wallet.id) : false"
    />
    <WalletForkModal
      v-model="incomplete"
      :busy="forking !== null"
      @confirm="copy"
    />
    <WalletTakeOverRotationModal v-model="takingOver" :peers="peers" />
  </ClientOnly>
</template>
