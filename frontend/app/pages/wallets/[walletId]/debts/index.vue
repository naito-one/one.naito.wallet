<script setup lang="ts">
import { moneyToNumber } from '~/lib/money'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'labels', 'debts', 'records'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, query: accountsQuery } = useWalletAccounts(walletId)
const { labels, query: labelsQuery } = useWalletLabels(walletId)
const { debts, query: debtsQuery } = useWalletDebts(walletId)

const loading = useFirstSync(
  ['accounts', 'labels', 'debts', 'records'],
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
    (debt) => debt.closed || moneyToNumber(debt.balance) === 0,
  ),
)

const creating = ref(false)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && debts.length === 0" class="h-24 w-full" />

    <template v-if="lent.length > 0">
      <h2 class="text-error w-full text-lg font-medium">
        {{ $t('pages.wallets-walletId-debts.lent') }}
      </h2>
      <DebtList :wallet-id="walletId" :debts="lent" />
    </template>

    <template v-if="borrowed.length > 0">
      <h2 class="text-success w-full text-lg font-medium">
        {{ $t('pages.wallets-walletId-debts.borrowed') }}
      </h2>
      <DebtList :wallet-id="walletId" :debts="borrowed" />
    </template>

    <template v-if="closed.length > 0">
      <h2 class="w-full text-lg font-medium">
        {{ $t('pages.wallets-walletId-debts.closed') }}
      </h2>
      <DebtList :wallet-id="walletId" :debts="closed" />
    </template>

    <UButton block @click="creating = true">
      {{ $t('pages.wallets-walletId-debts.create') }}
    </UButton>

    <DebtFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :accounts="accounts"
      :labels="labels"
      :debt="null"
    />
  </div>
</template>
