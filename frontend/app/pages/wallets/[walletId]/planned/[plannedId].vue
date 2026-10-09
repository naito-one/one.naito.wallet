<script setup lang="ts">
import { DateTime } from 'luxon'
import { CURRENCIES } from '~/lib/accounts'
import type { Occurrence } from '~/lib/planned'
import {
  dismissPlannedOccurrence,
  restorePlannedOccurrence,
} from '~/lib/planned'
import * as schema from '~/db/schema'
import { runAfterRedraw } from '~/utils'

definePageMeta({
  layout: 'wallet',
  backTo: (route) => `/wallets/${route.params.walletId}/planned`,
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'planned',
    'planned_labels',
    'planned_entries',
    'records',
    'record_labels',
  ],
})

const route = useRoute()
const { t, locale } = useI18n()
const failed = useErrorToast()
const notFound = usePlannedNotFound()

// the global wallet middleware refuses a route whose walletId or plannedId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)
const plannedId = computed(() => route.params.plannedId as string)

const {
  accounts,
  accountsById,
  categories,
  categoriesById,
  labels,
  labelsByRecord,
  queries,
} = useWalletData(walletId)
const { debts, query: debtsQuery } = useWalletDebts(walletId)
const {
  planned,
  labelsByPlanned,
  occurrencesOf,
  queries: plannedQueries,
} = useWalletPlanned(walletId)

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
    'record_labels',
  ],
  plannedQueries.planned,
  plannedQueries.entries,
  plannedQueries.records,
  queries.accounts,
  debtsQuery,
)

const payment = computed(() =>
  planned.value.find((one) => one.id === plannedId.value),
)

// a planned payment that is gone, or one of a wallet this device no longer holds, has nothing to show
watchEffect(() => {
  if (!loading.value && !payment.value) {
    void notFound(walletId.value)
  }
})

const currency = computed(
  () =>
    accountsById.value.get(payment.value?.accountId ?? '')?.currency ??
    CURRENCIES[0],
)

const occurrences = computed(() => occurrencesOf(plannedId.value))

function dateLabel(date: Date) {
  return DateTime.fromJSDate(date)
    .reconfigure({ locale: locale.value })
    .toLocaleString({ dateStyle: 'medium', timeStyle: 'short' })
}

const editing = ref(false)
const validating = ref<Occurrence | null>(null)
const validatingOpen = useTargetModal(validating)
const editingRecord = ref<schema.Record | null>(null)
const editingRecordOpen = useTargetModal(editingRecord)
const busy = ref(false)

async function onDismiss(occurrence: Occurrence, dismissed: boolean) {
  const current = payment.value
  if (busy.value || !current) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    if (dismissed) {
      await dismissPlannedOccurrence(current, occurrence.date)
    } else {
      await restorePlannedOccurrence(current, occurrence.date)
    }
  } catch (e) {
    failed(t('pages.wallets-walletId-planned-plannedId.dismissFailed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{
        $t(
          'pages.wallets-walletId-planned-plannedId.wallets-walletId-planned-plannedId',
        )
      }}
    </h2>

    <!-- create additional padding to align with the records below -->
    <div class="mb-4 w-full px-2">
      <RecordSkeleton v-if="!payment" />
      <PlannedItem
        v-else
        :planned="payment"
        :category="categoriesById.get(payment.categoryId)"
        :currency="currency"
      />
    </div>

    <ul v-if="loading && occurrences.length === 0" class="w-full">
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <ul class="w-full">
      <li
        v-for="occurrence of occurrences"
        :key="occurrence.record?.id ?? occurrence.date.toISOString()"
        class="border-default border-b py-1"
      >
        <!-- an occurrence that became a record reads as that record, since that is what the money did -->
        <template v-if="occurrence.record">
          <UTooltip arrow :text="$t('general.editRecord')">
            <button
              class="hover:bg-elevated w-full rounded-md p-2"
              @click="editingRecord = occurrence.record"
            >
              <RecordItem
                v-if="accountsById.get(occurrence.record.accountId)"
                :record="occurrence.record"
                :account="accountsById.get(occurrence.record.accountId)!"
                :category="categoriesById.get(occurrence.record.categoryId)"
                :labels="labelsByRecord.get(occurrence.record.id) ?? []"
              />
            </button>
          </UTooltip>
        </template>

        <div v-else class="flex w-full items-center gap-2 p-2">
          <div class="flex grow flex-col text-left">
            <span
              :class="occurrence.dismissed ? 'text-muted line-through' : ''"
            >
              {{ dateLabel(occurrence.date) }}
            </span>
            <span class="text-muted text-sm">
              {{
                occurrence.dismissed
                  ? $t('pages.wallets-walletId-planned-plannedId.dismissed')
                  : occurrence.future
                    ? $t('pages.wallets-walletId-planned-plannedId.upcoming')
                    : $t('pages.wallets-walletId-planned-plannedId.waiting')
              }}
            </span>
          </div>
          <Money
            :colored="false"
            :amount="payment?.value ?? '0'"
            :currency="currency"
            class="shrink-0"
          />
          <UButton
            v-if="!occurrence.dismissed"
            size="sm"
            :disabled="!payment"
            @click="validating = occurrence"
          >
            {{ $t('pages.wallets-walletId-planned-plannedId.validate') }}
          </UButton>
          <IconButton
            :label="
              occurrence.dismissed
                ? $t('pages.wallets-walletId-planned-plannedId.restore')
                : $t('pages.wallets-walletId-planned-plannedId.dismiss')
            "
            size="sm"
            color="neutral"
            variant="ghost"
            square
            :loading="busy"
            @click="onDismiss(occurrence, !occurrence.dismissed)"
          >
            <UIcon
              :name="
                occurrence.dismissed
                  ? 'material-symbols:undo-rounded'
                  : 'material-symbols:close-rounded'
              "
            />
          </IconButton>
        </div>
      </li>
    </ul>

    <p
      v-if="!loading && occurrences.length === 0"
      class="text-muted text-center italic"
    >
      {{ $t('general.noRecords') }}
    </p>

    <ul class="fixed right-8 bottom-16 flex items-end gap-4 print:hidden">
      <li>
        <IconButton
          :label="$t('components.recordFormModal.editPlanned')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          :disabled="!payment"
          @click="editing = true"
        >
          <UIcon class="text-lg" name="material-symbols:edit-outline-rounded" />
        </IconButton>
      </li>
    </ul>
  </div>

  <template v-if="payment">
    <RecordFormModal
      v-model:open="editing"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :planned="payment"
      :planned-labels="labelsByPlanned.get(payment.id) ?? []"
    />

    <RecordFormModal
      v-model:open="validatingOpen"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      :planned-labels="labelsByPlanned.get(payment.id) ?? []"
      :occurrence="
        validating ? { planned: payment, date: validating.date } : null
      "
    />
  </template>

  <RecordFormModal
    v-model:open="editingRecordOpen"
    :wallet-id="walletId"
    :accounts="accounts"
    :categories="categories"
    :labels="labels"
    :debts="debts"
    :record="editingRecord"
    :record-labels="
      editingRecord ? (labelsByRecord.get(editingRecord.id) ?? []) : []
    "
  />
</template>
