<script setup lang="ts">
import { CURRENCIES } from '~/lib/accounts'
import { isTransfer } from '~/lib/categories'
import { moneyToNumber } from '~/lib/money'
import { materialisePlanned } from '~/lib/planned'

definePageMeta({
  layout: 'wallet',
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'planned',
    'planned_labels',
    'planned_entries',
    'records',
  ],
})

const route = useRoute()
const { t } = useI18n()
const failed = useErrorToast()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, accountsById, categories, categoriesById, labels, queries } =
  useWalletData(walletId)
const { debts, query: debtsQuery } = useWalletDebts(walletId)
const { planned, queries: plannedQueries } = useWalletPlanned(walletId)

const loading = useFirstSync(
  [
    'accounts',
    'categories',
    'labels',
    'debts',
    'planned',
    'planned_labels',
    'planned_entries',
    'records',
  ],
  plannedQueries.planned,
  plannedQueries.entries,
  plannedQueries.records,
  queries.accounts,
  debtsQuery,
)

/**
 * Write the records of every occurrence that has come due on a planned payment that validates itself
 *
 * Only once the first sync is through: it is the one write the app makes without the user acting, and a device that already holds the row for an occurrence leaves it alone, so it must hold what the others wrote before it decides anything (docs/decisions.md)
 *
 * TODO: this is the only page declaring the streams it needs, so a payment that validates itself reaches the records page only after a visit here. Lift it into the wallet layout once statistics need the same rows
 */
const materialised = ref<string | null>(null)
watch(
  [loading, walletId],
  async ([busy, id]) => {
    if (busy || materialised.value === id) {
      return
    }
    materialised.value = id
    try {
      await materialisePlanned(id, new Date())
    } catch (e) {
      failed(t('pages.wallets-walletId-planned.materialiseFailed'), e)
    }
  },
  { immediate: true },
)

const kind = ref<'all' | 'income' | 'expense' | 'transfer'>('all')
const text = ref('')
const sort = ref<'name' | 'next'>('next')

/**
 * Which of the three a planned payment is, decided the way a record's is: its category makes it a transfer, and otherwise the sign of its amount says which way the money goes
 */
function kindOf(payment: (typeof planned.value)[number]) {
  if (
    isTransfer(
      categoriesById.value.get(payment.categoryId),
      payment.toAccountId,
    )
  ) {
    return 'transfer'
  }
  return moneyToNumber(payment.value) < 0 ? 'expense' : 'income'
}

const shown = computed(() => {
  const needle = text.value.trim().toLowerCase()
  const matching = planned.value.filter((payment) => {
    if (kind.value !== 'all' && kindOf(payment) !== kind.value) {
      return false
    }
    if (!needle) {
      return true
    }
    return [payment.name, payment.description, payment.payee]
      .filter(Boolean)
      .some((field) => field!.toLowerCase().includes(needle))
  })
  return matching.sort((one, other) => {
    if (sort.value === 'name') {
      return one.name.localeCompare(other.name)
    }
    // a payment with nothing left to come sits after the ones that still have a date
    return (
      (one.nextDate?.getTime() ?? Infinity) -
      (other.nextDate?.getTime() ?? Infinity)
    )
  })
})

const creating = ref(false)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-planned.wallets-walletId-planned') }}
    </h2>

    <ul v-if="loading && planned.length === 0" class="w-full">
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <p v-else-if="planned.length === 0" class="text-muted text-center italic">
      {{ $t('pages.wallets-walletId-planned.empty') }}
    </p>

    <p v-else-if="shown.length === 0" class="text-muted text-center italic">
      {{ $t('pages.wallets-walletId-planned.noMatch') }}
    </p>

    <ul class="w-full">
      <li v-for="payment of shown" :key="payment.id">
        <NuxtLink
          :to="`/wallets/${walletId}/planned/${payment.id}`"
          class="hover:bg-elevated block w-full rounded-md p-2"
        >
          <PlannedItem
            :planned="payment"
            :category="categoriesById.get(payment.categoryId)"
            :currency="
              accountsById.get(payment.accountId)?.currency ?? CURRENCIES[0]
            "
          />
        </NuxtLink>
      </li>
    </ul>

    <ul class="fixed right-8 bottom-20 flex items-end gap-4 print:hidden">
      <li>
        <IconButton
          :label="$t('general.createRecord')"
          :tooltip="{ content: { side: 'left' } }"
          square
          class="rounded-full p-5 shadow-lg"
          @click="creating = true"
        >
          <UIcon class="text-lg" name="material-symbols:add-rounded" />
        </IconButton>
      </li>
    </ul>
  </div>

  <PlannedFilterBar
    v-model:kind="kind"
    v-model:text="text"
    v-model:sort="sort"
  />

  <RecordFormModal
    v-model:open="creating"
    :wallet-id="walletId"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :debts="debts"
    :record="null"
    :record-labels="[]"
    warn-if-past
  />
</template>
