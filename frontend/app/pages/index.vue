<script setup lang="ts">
import * as schema from '~/db/schema'
import {
  readHomeSnapshot,
  saveHomeSnapshot,
  type HomeRow,
} from '~/lib/homeSnapshot'
import { unverifiedIssuer } from '~/lib/keyring'
import { lockedSession, session, untrustedSession } from '~/lib/session'
import { forkWallet } from '~/lib/wallet'
import type { AccessTarget, WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const { t } = useI18n()
const description = () => t('pages.index.description')
const title = () => t('pages.index.searchTitle')
useSeoMeta({
  titleTemplate: title,
  ogTitle: title,
  description,
  ogDescription: description,
})
const failed = useErrorToast()
// only the iOS app records Apple Pay payments
const testPayments = useIsDev() && import.meta.native === 'ios'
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

useTip(
  'first-wallet',
  () => [
    {
      target: 'wallet',
      title: t('pages.index.tip.title'),
      body: t('pages.index.tip.body'),
    },
  ],
  () =>
    !loading.value && items.value?.filter((item) => !item.demo).length === 1,
)

function issuerName(item: WalletItem) {
  return latest.value.get(item.held?.grantedBy || '')?.nickname
}

/**
 * Whether the unverified issuer is a known user whose keys changed
 */
function unverifiedIssuerKnown(item: WalletItem) {
  return latest.value.has(unverifiedIssuer(item.wallet.id) ?? '')
}

const build = useRuntimeConfig().app.buildId
const owner = () => (session.value ?? lockedSession.value)?.userId ?? null
const live = computed<HomeRow[] | undefined>(() =>
  items.value?.map((item) => ({
    item,
    issuerName: issuerName(item),
    unverifiedIssuerKnown: unverifiedIssuerKnown(item),
  })),
)
// rows saved by the last session, shown until the live list answers
const stored = ref<HomeRow[]>()
// after mounting, because the page is prerendered without it
onMounted(() => {
  stored.value = readHomeSnapshot(build, owner())
})
watch(live, (rows) => {
  if (!rows) {
    return
  }
  // the live list can become undefined again, such as after a lock. The saved rows are older than what it showed
  stored.value = undefined
  // an untrusted session leaves nothing behind
  if (!untrustedSession()) {
    saveHomeSnapshot(build, owner(), rows)
  }
})
const rows = computed(() => live.value ?? stored.value)

const creating = ref(false)
// offered instead of an empty wallet, while the user has none
const offeringDemo = ref(false)

function startCreate() {
  if (items.value?.length === 0) {
    offeringDemo.value = true
  } else {
    creating.value = true
  }
}
const editing = ref<schema.Wallet | null>(null)
// by id, so the share modal follows the grants as they change
const sharingId = ref<string | null>(null)
const sharing = computed<WalletItem | null>({
  get: () =>
    items.value?.find((item) => item.wallet.id === sharingId.value) ?? null,
  set: (item) => {
    sharingId.value = item?.wallet.id ?? null
  },
})
const access = ref<AccessTarget | null>(null)
const deleting = ref<WalletItem | null>(null)
const exporting = ref<WalletItem | null>(null)

// the export modal of the records page links here with `?export=<walletId>` to export the whole wallet
const route = useRoute()
watch(
  [items, () => route.query.export],
  async ([list, walletId]) => {
    if (!list || typeof walletId !== 'string') {
      return
    }
    // the query goes first, so a reload doesn't open the modal again
    await navigateTo({ query: {} }, { replace: true })
    exporting.value = list.find((item) => item.wallet.id === walletId) ?? null
  },
  { immediate: true },
)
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

function startRotate() {
  if (sharing.value) {
    access.value = { item: sharing.value }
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
    class="flex w-full grow flex-col items-center p-7 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <LogoHeader />

    <ul class="flex w-full flex-col gap-2">
      <li
        v-if="!rows?.length && (loading || !live)"
        class="bg-elevated flex animate-pulse items-center rounded-md"
      >
        <div class="my-2 ms-4 me-auto flex h-10 items-center justify-center">
          <div class="bg-muted h-4 w-24 rounded-full"></div>
        </div>

        <div
          v-if="session"
          class="mx-4 my-2 flex h-10 w-5 items-center justify-center"
        >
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
        v-for="{ item, ...row } of rows ?? []"
        :key="item.wallet.id"
        :data-tip="item.demo ? undefined : 'wallet'"
        :item="item"
        :issuer-name="row.issuerName"
        :unverified-issuer-known="row.unverifiedIssuerKnown"
        :forking="forking === item.wallet.id"
        :busy="forking !== null"
        :stored="!live"
        @take-over-rotation="takingOver = item"
        @share="sharing = item"
        @edit="editing = item.wallet"
        @fork="fork(item)"
        @export="exporting = item"
        @delete="deleting = item"
      />
    </ul>
    <UTooltip arrow :text="$t('pages.index.createTooltip')">
      <UButton block @click="startCreate" class="my-6">{{
        $t('general.createWallet')
      }}</UButton>
    </UTooltip>
    <p class="noscript-only text-muted mb-6 text-center">
      {{ $t('general.noScript') }}
    </p>

    <!-- it depends on the session. prerendered at build time, it would flash for every logged-in user -->
    <ClientOnly>
      <AlertUsingOffline class="mt-auto" />
      <DevQueuePayments v-if="testPayments" class="mt-6" />
    </ClientOnly>
  </div>
  <!-- these need the sync engine. a page prerendered at build time has none, and the modals start closed anyway -->
  <ClientOnly>
    <WalletDemoModal v-model:open="offeringDemo" @declined="creating = true" />
    <WalletCreateModal v-model:open="creating" />
    <WalletEditModal v-model="editing" />
    <WalletShareModal
      v-model="sharing"
      :peers="peers"
      @revoke="startRevoke"
      @share-again="startShareAgain"
      @rotate="startRotate"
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
