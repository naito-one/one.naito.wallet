<script setup lang="ts">
import { isTransfer } from '~/lib/categories'
import { moneyToNumber } from '~/lib/money'
import { matchesSearch } from '~/utils'
import type { FilterKind } from '~/lib/recordFilter'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const { t, locale } = useI18n()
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

const tab = useQueryParam('tab', 'active', ['active', 'ended'] as const)

const tabItems = computed(() =>
  (['active', 'ended'] as const).map((value) => ({
    value,
    label: t(`general.tabs.${value}`),
  })),
)

// an ended planned payment has no occurrence left to come or to approve
const inTab = computed(() =>
  planned.value.filter(
    (payment) => !payment.nextDate === (tab.value === 'ended'),
  ),
)

const kind = useQueryParam<FilterKind>('kind', 'all', [
  'all',
  'income',
  'expense',
  'transfer',
])
const text = useQueryParam('q', '')
const sort = useQueryParam('sort', 'next', ['name', 'next'] as const)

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
        payment.description,
        payment.payee,
        categoriesById.value.get(payment.categoryId)?.name,
        describePlanned(payment),
        ...payment.labels.map((label) => label.name),
      ]),
  )
  return matching.sort((one, other) => {
    if (sort.value === 'name') {
      return (
        (one.description ?? '').localeCompare(
          other.description ?? '',
          locale.value,
        ) || one.id.localeCompare(other.id)
      )
    }
    // payments with no next occurrence go last. Two of them give NaN, so the id decides
    return (
      (one.nextDate?.getTime() ?? Infinity) -
        (other.nextDate?.getTime() ?? Infinity) ||
      one.id.localeCompare(other.id)
    )
  })
})

const creating = ref(false)

useTip(
  'planned-open',
  () => [
    {
      target: 'planned-item',
      title: t('pages.wallets-walletId-planned.openTip.title'),
      body: t('pages.wallets-walletId-planned.openTip.body'),
    },
  ],
  () => shown.value.length > 0,
)
useTip(
  'planned-form',
  () => [
    {
      target: 'record-schedule',
      title: t('pages.wallets-walletId-planned.formTip.title'),
      body: t('pages.wallets-walletId-planned.formTip.body'),
    },
  ],
  () => creating.value,
)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-planned.wallets-walletId-planned') }}
    </h2>
    <p class="text-muted -mt-3 text-center text-sm">
      {{ $t('pages.wallets-walletId-planned.showsAll') }}
    </p>

    <UTabs
      color="secondary"
      :content="false"
      :model-value="tab"
      :items="tabItems"
      class="w-full"
      @update:model-value="tab = $event as 'active' | 'ended'"
    />

    <ul v-if="loading && inTab.length === 0" class="w-full">
      <li v-for="n in 5" :key="n" class="p-2">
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
          data-tip="planned-item"
          :to="`/wallets/${walletId}/planned/${payment.id}`"
          class="hover:bg-elevated block w-full rounded-md p-2"
        >
          <PlannedItem
            :planned="payment"
            :category="categoriesById.get(payment.categoryId)"
            :account="accountsById.get(payment.accountId)"
            :pending-known="materialised"
          />
        </NuxtLink>
      </li>
    </ul>

    <ul
      class="pointer-events-none fixed inset-e-8 bottom-[calc(5rem+var(--safe-bottom))] flex items-end gap-4 *:pointer-events-auto print:hidden"
    >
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
