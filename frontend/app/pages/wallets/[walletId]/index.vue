<script setup lang="ts">
definePageMeta({
  layout: 'wallet',
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'records',
    'record_labels',
  ],
})

const route = useRoute()

// `<DevOnly>` only renders under the dev server, so a deployed dev build checks its environment instead
const showDevTools = import.meta.appEnv !== 'prod'

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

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

/**
 * Ids of the accounts the page is filtered to. Empty means every account
 */
const shown = ref(new Set<string>())
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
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
    />
  </div>
</template>
