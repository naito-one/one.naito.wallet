<script setup lang="ts">
import { runAfterRedraw } from '~/utils'

definePageMeta({
  layout: 'wallet',
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'records',
    'record_labels',
    'planned',
    'planned_labels',
    'planned_entries',
  ],
})

const route = useRoute()

// `<DevOnly>` only renders under the dev server, so a deployed dev build checks its environment instead
const showDevTools = useIsDev()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const { accounts, categories, labels, labelsByRecord, queries } =
  useWalletData(walletId)
const { debts } = useWalletDebts(walletId)
const currency = useWalletCurrency(walletId)

const loading = useFirstSync(
  ['accounts', 'categories', 'labels'],
  queries.accounts,
  queries.categories,
  queries.labels,
)

const highlightCreate = ref(false)
let timeout: ReturnType<typeof setTimeout> | undefined

async function onRequiresAccount() {
  clearTimeout(timeout)
  highlightCreate.value = false
  await runAfterRedraw()
  highlightCreate.value = true
  // timeout should match animation duration
  timeout = setTimeout(() => {
    highlightCreate.value = false
  }, 1000)
}

/**
 * Ids of the accounts the page is filtered to. Empty means every account
 */
const shown = ref(new Set<string>())
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <OverviewTotal
      :loading="loading"
      :accounts="accounts"
      :currency="currency"
    />

    <OverviewAccounts
      v-model:shown="shown"
      :loading="loading"
      :wallet-id="walletId"
      :accounts="accounts"
      :highlight-create="highlightCreate"
    />

    <OverviewRecords
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :debts="debts"
      :shown="shown"
    />

    <LazyDevSeedRecords
      v-if="showDevTools"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
    />

    <RecordCreateButton
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      @requires-account="onRequiresAccount"
    />
  </div>
</template>
