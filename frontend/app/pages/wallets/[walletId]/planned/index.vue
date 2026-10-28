<script setup lang="ts">
import { CURRENCIES } from '~/lib/accounts'
import { isTransfer } from '~/lib/categories'
import { moneyToNumber } from '~/lib/money'
import { matchesSearch } from '~/utils'
import type { FilterKind } from '~/components/FilterBar.vue'

definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { describePlanned } = useRecurrenceText()
const sides = useInlineSides()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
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

const materialised = useMaterialisePlanned(walletId)

const tab = computed(() => (route.query.tab === 'ended' ? 'ended' : 'active'))

const tabItems = computed(() =>
  (['active', 'ended'] as const).map((value) => ({
    value,
    label: t(`pages.wallets-walletId-planned.tabs.${value}`),
  })),
)

/**
 * Returns true if the planned payment has no occurrence left to come or to approve
 */
function ended(payment: (typeof planned.value)[number]) {
  return (
    !payment.nextDate &&
    // we record the due occurrences of an auto-validated payment ourselves, so they never wait for approval
    (payment.pending.length === 0 || payment.autoValidate)
  )
}

const inTab = computed(() =>
  planned.value.filter((payment) => ended(payment) === (tab.value === 'ended')),
)

const kind = ref<FilterKind>('all')
const text = ref('')
const sort = ref<'name' | 'next'>('next')

const kindItems = computed(() => [
  { value: 'all' as const, label: t('general.all') },
  ...(['income', 'expense', 'transfer'] as const).map((value) => ({
    value,
    label: t(`pages.wallets-walletId-planned.kinds.${value}`),
  })),
])

const sortItems = computed(() => [
  { value: 'name' as const, label: t('general.sorts.name') },
  {
    value: 'next' as const,
    label: t('pages.wallets-walletId-planned.sortNext'),
  },
])

/**
 * Whether a planned payment is a transfer, an income or an expense, decided like a record's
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
  const matching = inTab.value.filter(
    (payment) =>
      (kind.value === 'all' || kindOf(payment) === kind.value) &&
      matchesSearch(text.value, [
        payment.name,
        payment.description,
        payment.payee,
        categoriesById.value.get(payment.categoryId)?.name,
        describePlanned(payment),
        ...payment.labels.map((label) => label.name),
      ]),
  )
  return matching.sort((one, other) => {
    if (sort.value === 'name') {
      return one.name.localeCompare(other.name)
    }
    // payments with no next occurrence go last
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
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-planned.wallets-walletId-planned') }}
    </h2>

    <UTabs
      color="secondary"
      :content="false"
      :model-value="tab"
      :items="tabItems"
      class="w-full"
      @update:model-value="router.replace({ query: { tab: $event } })"
    />

    <ul v-if="loading && inTab.length === 0" class="w-full">
      <li class="p-2">
        <PlannedSkeleton />
      </li>
      <li class="p-2">
        <PlannedSkeleton />
      </li>
    </ul>

    <p v-else-if="planned.length === 0" class="text-muted text-center italic">
      {{ $t('pages.wallets-walletId-planned.empty') }}
    </p>

    <p v-else-if="inTab.length === 0" class="text-muted text-center italic">
      {{ $t(`pages.wallets-walletId-planned.emptyTab.${tab}`) }}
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
            :pending-known="materialised"
          />
        </NuxtLink>
      </li>
    </ul>

    <ul class="fixed inset-e-8 bottom-20 flex items-end gap-4 print:hidden">
      <li>
        <IconButton
          :label="
            $t(
              accounts.length === 0
                ? 'general.requiresAccount'
                : 'general.createPlanned',
            )
          "
          :tooltip="{ content: { side: sides.start } }"
          square
          class="rounded-full p-5 shadow-lg"
          :disabled="accounts.length === 0"
          @click="creating = true"
          icon="material-symbols:add-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
    </ul>
  </div>

  <FilterBar
    v-model:kind="kind"
    v-model:text="text"
    v-model:sort="sort"
    :kinds="kindItems"
    :sorts="sortItems"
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
