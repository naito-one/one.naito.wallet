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
const { describePlanned } = useRecurrenceText()
const failed = useErrorToast()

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

/**
 * Write the records of every due occurrence of the planned payments that validate themselves
 *
 * We wait for the first sync, so we see the records other devices already wrote for an occurrence
 *
 * TODO: this only runs on this page, so the records appear only after a visit here. Move it into the wallet layout once statistics need these rows
 */
const materialised = ref<string | null>(null)
/**
 * Id of the wallet whose due occurrences we finished writing. Until then, the pending counts include occurrences that validate themselves
 */
const materialisedDone = ref<string | null>(null)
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
    } finally {
      materialisedDone.value = id
    }
  },
  { immediate: true },
)

const kind = ref<'all' | 'income' | 'expense' | 'transfer'>('all')
const text = ref('')
const sort = ref<'name' | 'next'>('next')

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
  const needle = text.value.trim().toLowerCase()
  const matching = planned.value.filter((payment) => {
    if (kind.value !== 'all' && kindOf(payment) !== kind.value) {
      return false
    }
    if (!needle) {
      return true
    }
    return [
      payment.name,
      payment.description,
      payment.payee,
      categoriesById.value.get(payment.categoryId)?.name,
      describePlanned(payment),
      ...payment.labels.map((label) => label.name),
    ]
      .filter(Boolean)
      .some((field) => field!.toLowerCase().includes(needle))
  })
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
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0 pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-planned.wallets-walletId-planned') }}
    </h2>

    <ul v-if="loading && planned.length === 0" class="w-full">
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
            :pending-known="materialisedDone === walletId"
          />
        </NuxtLink>
      </li>
    </ul>

    <ul class="fixed right-8 bottom-20 flex items-end gap-4 print:hidden">
      <li>
        <IconButton
          :label="$t('general.createPlanned')"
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
