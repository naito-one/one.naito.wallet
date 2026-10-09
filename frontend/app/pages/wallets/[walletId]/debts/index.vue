<script setup lang="ts">
import { moneyToNumber } from '~/lib/money'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'categories', 'labels', 'debts', 'records'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, query: accountsQuery } = useWalletAccounts(walletId)
const { categories } = useWalletCategories(walletId)
const { labels, query: labelsQuery } = useWalletLabels(walletId)
const { debts, query: debtsQuery } = useWalletDebts(walletId)

const loading = useFirstSync(
  ['accounts', 'categories', 'labels', 'debts', 'records'],
  debtsQuery,
  accountsQuery,
  labelsQuery,
)

// a debt holding nothing is settled whether it was closed or not, so it reads as closed
const open = computed(() =>
  debts.value.filter(
    (debt) => !debt.closed && moneyToNumber(debt.balance) !== 0,
  ),
)
const lent = computed(() =>
  open.value.filter((debt) => moneyToNumber(debt.balance) < 0),
)
const borrowed = computed(() =>
  open.value.filter((debt) => moneyToNumber(debt.balance) > 0),
)
const closed = computed(() =>
  debts.value.filter(
    // in theory, adding an entry to a debt that brings the balance to zero closes that debt
    // and the UI prevents reopening it
    // for sanity, we also show not closed but with a balance of zero as closed
    (debt) => debt.closed || moneyToNumber(debt.balance) === 0,
  ),
)

const creating = ref(false)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-debts.wallets-walletId-debts') }}
    </h2>

    <template v-if="loading && debts.length === 0">
      <div class="flex justify-center">
        <USkeleton class="h-6 w-24" />
      </div>
      <ul class="w-full">
        <li class="p-2">
          <DebtSkeleton />
        </li>
        <li class="p-2">
          <DebtSkeleton />
        </li>
      </ul>
    </template>

    <template v-if="lent.length > 0">
      <h3 class="w-full text-center font-medium text-red-700 dark:text-red-400">
        {{ $t('pages.wallets-walletId-debts.lent') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="lent" />
    </template>

    <template v-if="borrowed.length > 0">
      <h3
        class="w-full text-center font-medium text-green-700 dark:text-green-400"
      >
        {{ $t('pages.wallets-walletId-debts.borrowed') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="borrowed" />
    </template>

    <template v-if="closed.length > 0">
      <h3 class="w-full text-center font-medium">
        {{ $t('pages.wallets-walletId-debts.closed') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="closed" />
    </template>

    <UButton block @click="creating = true">
      {{ $t('general.createDebt') }}
    </UButton>

    <RecordFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      new-debt
    />
  </div>
</template>
