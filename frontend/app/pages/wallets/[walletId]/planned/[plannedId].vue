<script setup lang="ts">
import { DateTime } from 'luxon'
import type { Occurrence } from '~/lib/planned'
import {
  dismissPlannedOccurrence,
  isPlannedArchived,
  plannedRecurrence,
  restorePlannedOccurrence,
  setPlannedArchived,
} from '~/lib/planned'
import * as schema from '~/db/schema'
import { runAfterRedraw } from '~/utils'

definePageMeta({
  layout: 'wallet',
  backTo: (route) => `/wallets/${route.params.walletId}/planned`,
})

const route = useRoute()
const { t, locale } = useI18n()
const failed = useErrorToast()
const notFound = usePlannedNotFound()
const router = useRouter()
const localePath = useLocalePath()
const modalHistory = useNuxtApp().$modalHistory
const editing = ref(false)

// the global wallet middleware already checked that walletId and plannedId are UUIDs, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const materialised = useMaterialisePlanned(walletId)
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

// true once the user deleted the planned payment, while we leave the page
const leaving = ref(false)

// the form deleting the payment is still open when it disappears. We keep the last one found until we leave, so the form isn't torn down while open
const payment = computed<PlannedWithSchedule | undefined>(
  (previous) =>
    planned.value.find((one) => one.id === plannedId.value) ??
    (editing.value || leaving.value ? previous : undefined),
)

/**
 * Debts the planned payment repays or adds to
 */
const paymentDebts = computed(() => {
  const ids = new Set([
    ...(payment.value?.debtId ? [payment.value.debtId] : []),
    ...(payment.value?.shares.map((share) => share.debtId) ?? []),
  ])
  return debts.value.filter((debt) => ids.has(debt.id))
})

/**
 * Go back to the previous page once the form closed, or to the wallet's planned payments when there is none
 */
async function leave() {
  leaving.value = true
  await modalHistory.idle()
  if (window.history.state?.back) {
    router.back()
  } else {
    await navigateTo(localePath(`/wallets/${walletId.value}/planned`), {
      replace: true,
    })
  }
}

// leave when the planned payment is gone
watchEffect(() => {
  if (!loading.value && !payment.value) {
    void notFound(walletId.value)
  }
})

// occurrences are built from several queries. We wait for all of them, otherwise an occurrence shows as pending before its record loads
const occurrences = computed(() =>
  [
    plannedQueries.planned,
    plannedQueries.entries,
    plannedQueries.records,
    queries.accounts,
  ].some((query) => query.rows.value === undefined)
    ? []
    : occurrencesOf(plannedId.value),
)

function dateLabel(date: Date) {
  return DateTime.fromJSDate(date)
    .reconfigure({ locale: locale.value })
    .toLocaleString({ dateStyle: 'medium', timeStyle: 'short' })
}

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

// a one-time payment has no recurrence to end. We can't rewrite a rule the form can't read
const archivable = computed(
  () =>
    payment.value !== undefined && plannedRecurrence(payment.value) !== null,
)
const archived = computed(
  () =>
    payment.value !== undefined && isPlannedArchived(payment.value, new Date()),
)
const archiveLabel = computed(() =>
  archived.value
    ? t('pages.wallets-walletId-planned-plannedId.unarchive')
    : t('pages.wallets-walletId-planned-plannedId.archive'),
)
const confirmingArchive = ref(false)
useModalHistory(confirmingArchive)
const archiving = ref(false)

async function onToggleArchived() {
  const current = payment.value
  if (archiving.value || !current) {
    return
  }
  archiving.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await setPlannedArchived(current, !archived.value)
    confirmingArchive.value = false
  } catch (e) {
    failed(t('pages.wallets-walletId-planned-plannedId.archiveFailed'), e)
  } finally {
    archiving.value = false
  }
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-34 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 md:pb-37 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{
        $t(
          'pages.wallets-walletId-planned-plannedId.wallets-walletId-planned-plannedId',
        )
      }}
    </h2>

    <!-- padding to align with the records below -->
    <div class="mb-4 w-full px-2">
      <PlannedSkeleton v-if="!payment" />
      <PlannedItem
        v-else
        :planned="payment"
        :category="categoriesById.get(payment.categoryId)"
        :account="accountsById.get(payment.accountId)"
        :pending-known="!loading && materialised"
      />
      <ul v-if="paymentDebts.length > 0" class="mt-2 flex flex-wrap gap-2">
        <li v-for="debt of paymentDebts" :key="debt.id">
          <UButton
            :to="`/wallets/${walletId}/debts/${debt.id}`"
            color="neutral"
            variant="soft"
            size="md"
            icon="material-symbols:handshake-outline-rounded"
          >
            {{
              $t('pages.wallets-walletId-planned-plannedId.debt', {
                payee: debt.payee,
              })
            }}
          </UButton>
        </li>
      </ul>
    </div>

    <ul v-if="loading && occurrences.length === 0" class="w-full">
      <li class="p-2">
        <div class="w-full">
          <div class="flex w-full gap-4">
            <div class="flex grow flex-col items-start">
              <USkeleton class="my-1 h-4 w-48" />
              <USkeleton class="my-1 h-4 w-24" />
            </div>
            <div class="flex shrink-0 items-center justify-end gap-2">
              <USkeleton class="my-1 h-4 w-20" />
              <USkeleton class="size-9 shrink-0 rounded-md" />
              <USkeleton class="size-9 shrink-0 rounded-md" />
            </div>
          </div>
        </div>
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
      <li class="p-2">
        <RecordSkeleton />
      </li>
    </ul>

    <!-- 64 is the height of an occurrence without a description -->
    <VirtualList
      v-slot="{ item: occurrence }"
      :items="occurrences"
      :key-of="
        (occurrence) => occurrence.record?.id ?? occurrence.date.toISOString()
      "
      :estimate-size="64"
    >
      <!-- an occurrence that became a record is shown as that record -->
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

      <div
        v-else
        class="hover:bg-elevated flex w-full items-center gap-2 rounded-md p-2"
      >
        <div class="flex grow flex-col text-start">
          <span :class="occurrence.dismissed ? 'text-muted line-through' : ''">
            {{ dateLabel(occurrence.date) }}
          </span>
          <span
            :class="
              occurrence.dismissed || occurrence.future
                ? 'text-muted'
                : 'text-warning'
            "
          >
            {{
              occurrence.dismissed
                ? $t('pages.wallets-walletId-planned-plannedId.dismissed')
                : occurrence.future
                  ? payment?.autoValidate
                    ? $t(
                        'pages.wallets-walletId-planned-plannedId.upcomingAuto',
                      )
                    : $t('pages.wallets-walletId-planned-plannedId.upcoming')
                  : $t('pages.wallets-walletId-planned-plannedId.waiting')
            }}
          </span>
        </div>
        <IconButton
          v-if="occurrence.dismissed"
          :label="$t('pages.wallets-walletId-planned-plannedId.restore')"
          color="neutral"
          variant="soft"
          square
          :loading="busy"
          icon="material-symbols:undo-rounded"
          @click="onDismiss(occurrence, false)"
        />
        <template v-else>
          <!-- recording a payment that validates itself before its date skips the automatic recording -->
          <IconButton
            v-if="occurrence.future && payment?.autoValidate"
            :label="$t('components.recordFormModal.validateEarly')"
            color="neutral"
            square
            variant="soft"
            icon="material-symbols:check-rounded"
            @click="validating = occurrence"
          />
          <IconButton
            v-else
            :label="$t('pages.wallets-walletId-planned-plannedId.validate')"
            square
            variant="soft"
            :disabled="!payment"
            icon="material-symbols:check-rounded"
            @click="validating = occurrence"
          />
          <IconButton
            :label="$t('pages.wallets-walletId-planned-plannedId.dismiss')"
            color="neutral"
            variant="soft"
            square
            :loading="busy"
            icon="material-symbols:close-rounded"
            @click="onDismiss(occurrence, true)"
          />
        </template>
      </div>
    </VirtualList>

    <p
      v-if="!loading && occurrences.length === 0"
      class="text-muted text-center italic"
    >
      {{ $t('general.noRecords') }}
    </p>

    <ul
      class="pointer-events-none fixed inset-e-8 bottom-[calc(4rem+var(--safe-bottom))] flex items-end gap-4 *:pointer-events-auto print:hidden"
    >
      <li>
        <IconButton
          :label="$t('components.recordFormModal.editPlanned')"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          :disabled="!payment"
          @click="editing = true"
          icon="material-symbols:edit-outline-rounded"
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
      <li>
        <IconButton
          :label="archiveLabel"
          :tooltip="{ content: { side: 'top' } }"
          square
          color="secondary"
          class="rounded-full p-5 shadow-lg"
          :disabled="!archivable"
          @click="confirmingArchive = true"
          :icon="
            archived
              ? 'material-symbols:folder-open-outline-rounded'
              : 'material-symbols:folder-zip-outline-rounded'
          "
          :ui="{ leadingIcon: 'size-5!' }"
        />
      </li>
    </ul>
  </div>

  <template v-if="payment">
    <UModal v-model:open="confirmingArchive" :title="archiveLabel">
      <template #body>
        <p>
          {{
            archived
              ? $t('pages.wallets-walletId-planned-plannedId.unarchiveWarning')
              : $t('pages.wallets-walletId-planned-plannedId.archiveWarning')
          }}
        </p>
        <div class="mt-6 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            @click="confirmingArchive = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton block :loading="archiving" @click="onToggleArchived">
            {{ $t('general.confirm') }}
          </UButton>
        </div>
      </template>
    </UModal>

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
      @deleted="leave"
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
