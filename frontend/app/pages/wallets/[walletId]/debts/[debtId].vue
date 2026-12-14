<script setup lang="ts">
import { and, asc, desc, eq, getTableColumns, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { deleteRepayments, setDebtClosed } from '~/lib/debts'
import { addMoney, moneyToNumber } from '~/lib/money'
import { plannedZone } from '~/lib/planned'
import { nextOccurrence } from '~/lib/recurrence'
import { DateTime } from 'luxon'
import { runAfterRedraw } from '~/utils'
import type { PlannedWithSchedule } from '~/composables/useWalletPlanned'

definePageMeta({
  layout: 'wallet',
  backTo: (route) => `/wallets/${route.params.walletId}/debts`,
})

const route = useRoute()
const { t } = useI18n()
const failed = useErrorToast()
const notFound = useDebtNotFound()

// the global wallet middleware already checked that walletId and debtId are UUIDs, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const materialised = useMaterialisePlanned(walletId)
const debtId = computed(() => route.params.debtId as string)

const {
  accounts,
  accountsById,
  categories,
  categoriesById,
  labels,
  labelsByRecord,
  queries,
} = useWalletData(walletId)
const { debts, query } = useWalletDebts(walletId)
const {
  planned,
  unsettledBetween,
  queries: plannedQueries,
} = useWalletPlanned(walletId)

/**
 * Planned payments with a payment still to come that repay the debt or add to it through a share
 */
const debtPlanned = computed(() =>
  planned.value.filter(
    (payment) =>
      payment.nextDate !== null &&
      (payment.debtId === debtId.value ||
        payment.shares.some((share) => share.debtId === debtId.value)),
  ),
)

/**
 * Planned repayments with a payment still to come
 */
const repayments = computed(() =>
  debtPlanned.value.filter((payment) => payment.debtId === debtId.value),
)

/**
 * Get the amount a planned payment adds to the debt. That is its value when it repays the debt, plus its shares with the debt
 */
function debtAmount(payment: PlannedWithSchedule) {
  let total = payment.debtId === debtId.value ? payment.value : '0'
  for (const share of payment.shares) {
    if (share.debtId === debtId.value) {
      total = addMoney(total, share.value)
    }
  }
  return total
}

const records = liveIncrementalQuery(
  () =>
    db
      .select(getTableColumns(schema.records))
      .from(schema.records)
      .innerJoin(
        schema.accounts,
        eq(schema.accounts.id, schema.records.accountId),
      )
      .where(
        and(
          eq(schema.records.debtId, debtId.value),
          not(schema.accounts.deleted),
          not(schema.records.deleted),
        ),
      )
      // the two sides of a transfer share their datetime. The outgoing side goes first, so the order never changes between queries
      .orderBy(
        desc(schema.records.datetime),
        asc(schema.records.value),
        asc(schema.records.id),
      ),
  schema.records.id,
)

const debtRecords = computed(() => records.rows.value ?? [])

const loading = useFirstSync(
  [
    'accounts',
    'categories',
    'labels',
    'debts',
    'records',
    'record_labels',
    'planned',
    'planned_shares',
  ],
  query,
  records,
  queries.accounts,
  plannedQueries.planned,
  plannedQueries.shares,
)

const debt = computed(() =>
  debts.value.find((debt) => debt.id === debtId.value),
)

// leave when the debt is gone
watchEffect(() => {
  if (!loading.value && !debt.value) {
    void notFound(walletId.value)
  }
})

const balance = computed(() => moneyToNumber(debt.value?.balance ?? '0'))

/**
 * Balance once the debt's planned payments are recorded, counting the occurrences of the next year. Undefined without planned payments
 */
const projection = computed(() => {
  if (!debt.value || debtPlanned.value.length === 0) {
    return undefined
  }
  const until = DateTime.now().plus({ years: 1 }).toJSDate()
  const amounts = new Map(
    debtPlanned.value.map((payment) => [payment.id, debtAmount(payment)]),
  )
  let total = debt.value.balance
  for (const { planned: payment } of unsettledBetween(new Date(0), until)) {
    total = addMoney(total, amounts.get(payment.id) ?? '0')
  }
  const capped = debtPlanned.value.some(
    (payment) =>
      nextOccurrence(
        payment.startDate,
        payment.recurrenceRule,
        until,
        plannedZone(payment),
      ) !== null,
  )
  return { balance: total, capped }
})

const state = computed(() => {
  // a debt with a zero balance reads as closed, even if it isn't
  if (debt.value?.closed || balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})
useTip(
  'debt-details',
  () => [
    {
      target: 'debt-edit',
      side: 'top',
      title: t('pages.wallets-walletId-debts-debtId.tip.editTitle'),
      body: t('pages.wallets-walletId-debts-debtId.tip.editBody'),
    },
    {
      target: 'debt-plan',
      side: 'top',
      title: t('pages.wallets-walletId-debts-debtId.tip.planTitle'),
      body: t('pages.wallets-walletId-debts-debtId.tip.planBody'),
    },
  ],
  () => Boolean(debt.value) && state.value !== 'closed',
)

const stateLabel = computed(() =>
  debt.value
    ? t('pages.wallets-walletId-debts-debtId.state', {
        state: t(`pages.wallets-walletId-debts.${state.value}`),
      })
    : '',
)

/**
 * Label of the close button. Closing writes off money lent, or forgives money borrowed
 */
const closeLabel = computed(() => {
  if (debt.value?.closed) {
    return t('pages.wallets-walletId-debts-debtId.reopen')
  }
  return balance.value > 0
    ? t('pages.wallets-walletId-debts-debtId.ignore')
    : t('pages.wallets-walletId-debts-debtId.forgive')
})

const editing = ref(false)
const repaying = ref(false)
const planningRepayment = ref(false)
const offeringCleanup = ref(false)
useModalHistory(offeringCleanup)

// the balance reaching zero while the page is open settled the debt, so the planned repayments have nothing left to repay
watch(balance, (now, before) => {
  if (before !== 0 && now === 0 && repayments.value.length > 0) {
    offeringCleanup.value = true
  }
})

async function onDeleteRepayments() {
  if (busy.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await deleteRepayments(debtId.value)
    offeringCleanup.value = false
  } catch (e) {
    failed(t('pages.wallets-walletId-debts-debtId.deleteRepaymentsFailed'), e)
  } finally {
    busy.value = false
  }
}
const confirmingClose = ref(false)
useModalHistory(confirmingClose)
const busy = ref(false)

async function onToggleClosed() {
  const current = debt.value
  if (busy.value || !current) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await setDebtClosed(current.id, !current.closed)
    confirmingClose.value = false
  } catch (e) {
    failed(t('pages.wallets-walletId-debts-debtId.closeFailed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-34 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 md:pb-37 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{
        $t('pages.wallets-walletId-debts-debtId.wallets-walletId-debts-debtId')
      }}
      {{ stateLabel }}
    </h2>

    <!-- padding to align with the records, which need it for their hover background -->
    <div class="mb-4 w-full px-2">
      <DebtSkeleton v-if="!debt" />
      <DebtItem v-else :debt="debt" :projection="projection" />
    </div>

    <template v-if="loading || debtPlanned.length > 0">
      <h3 class="w-full px-2 font-medium">
        {{ $t('pages.wallets-walletId-debts-debtId.planned') }}
      </h3>
      <div v-if="loading && debtPlanned.length === 0" class="w-full p-2">
        <PlannedSkeleton />
      </div>
      <ul class="w-full">
        <li v-for="payment of debtPlanned" :key="payment.id">
          <NuxtLink
            :to="`/wallets/${walletId}/planned/${payment.id}`"
            class="hover:bg-elevated block w-full rounded-md p-2"
          >
            <PlannedItem
              :planned="payment"
              :amount="debtAmount(payment)"
              :category="categoriesById.get(payment.categoryId)"
              :account="accountsById.get(payment.accountId)"
              :pending-known="materialised"
            />
          </NuxtLink>
        </li>
      </ul>
      <h3 class="w-full px-2 font-medium">
        {{ $t('pages.wallets-walletId-debts-debtId.records') }}
      </h3>
    </template>

    <ul v-if="loading && debtRecords.length === 0" class="w-full">
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <RecordList
      :wallet-id="walletId"
      :debts="debts"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :records="debtRecords"
    />

    <ul
      class="pointer-events-none fixed inset-e-8 bottom-[calc(4rem+var(--safe-bottom))] flex items-end gap-4 *:pointer-events-auto"
    >
      <li>
        <IconButton
          :label="$t('general.addRecord')"
          :tooltip="{ content: { side: 'top' } }"
          square
          class="rounded-full p-5 shadow-lg"
          @click="repaying = true"
          :disabled="!debt"
          icon="material-symbols:add-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
      <li>
        <IconButton
          :label="$t('pages.wallets-walletId-debts-debtId.planRepayment')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          data-tip="debt-plan"
          @click="planningRepayment = true"
          :disabled="!debt || state === 'closed'"
          icon="material-symbols:event-upcoming-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
      <li>
        <IconButton
          :label="$t('general.editDebt')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          data-tip="debt-edit"
          @click="editing = true"
          :disabled="!debt"
          icon="material-symbols:edit-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
      <li>
        <IconButton
          :label="closeLabel"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          @click="confirmingClose = true"
          :disabled="!debt || balance === 0"
          :icon="
            debt?.closed
              ? 'material-symbols:folder-open-outline-rounded'
              : 'material-symbols:folder-zip-outline-rounded'
          "
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
    </ul>
  </div>

  <template v-if="debt">
    <DebtFormModal v-model:open="editing" :debt="debt" />

    <RecordFormModal
      v-model:open="repaying"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :debt-id="debt.id"
      settle
    />

    <RecordFormModal
      v-model:open="planningRepayment"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :debt-id="debt.id"
      plan-repayment
    />

    <UModal
      v-model:open="offeringCleanup"
      :title="$t('pages.wallets-walletId-debts-debtId.settledTitle')"
    >
      <template #body>
        <p>
          {{
            $t(
              'pages.wallets-walletId-debts-debtId.settledQuestion',
              repayments.length,
            )
          }}
        </p>
        <div class="mt-6 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            @click="offeringCleanup = false"
          >
            {{ $t('pages.wallets-walletId-debts-debtId.keepRepayments') }}
          </UButton>
          <UButton block :loading="busy" @click="onDeleteRepayments">
            {{ $t('pages.wallets-walletId-debts-debtId.deleteRepayments') }}
          </UButton>
        </div>
      </template>
    </UModal>

    <UModal v-model:open="confirmingClose" :title="closeLabel">
      <template #body>
        <p>
          {{
            debt.closed
              ? $t('pages.wallets-walletId-debts-debtId.reopenWarning')
              : $t('pages.wallets-walletId-debts-debtId.closeWarning')
          }}
        </p>
        <div class="mt-6 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            @click="confirmingClose = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton block :loading="busy" @click="onToggleClosed">
            {{ $t('general.confirm') }}
          </UButton>
        </div>
      </template>
    </UModal>
  </template>
</template>
