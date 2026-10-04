<script setup lang="ts">
definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'categories', 'labels', 'records', 'record_labels'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, categories, labels, labelsByRecord, queries } =
  useWalletData(walletId)

const loading = useFirstSync(
  ['accounts', 'categories', 'labels'],
  queries.accounts,
  queries.categories,
  queries.labels,
)

/**
 * The accounts the page is narrowed to. Empty means every account of the wallet
 */
const shown = ref(new Set<string>())
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && accounts.length === 0" class="h-32 w-full" />

    <OverviewTotal :accounts="accounts" />

    <OverviewAccounts
      v-model:shown="shown"
      :wallet-id="walletId"
      :accounts="accounts"
    />

    <OverviewRecords
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :shown="shown"
    />

    <DevOnly>
      <DevSeedRecords
        :accounts="accounts"
        :categories="categories"
        :labels="labels"
      />
    </DevOnly>

    <RecordCreateButton
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
    />
  </div>
</template>
