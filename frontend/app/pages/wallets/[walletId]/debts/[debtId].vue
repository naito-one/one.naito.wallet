<script setup lang="ts">
import { and, desc, eq, not } from 'drizzle-orm'
import { db, liveIncrementalQuery } from '~/db/database'
import * as schema from '~/db/schema'
import { setDebtClosed } from '~/lib/debts'
import { moneyToNumber } from '~/lib/money'
import { runAfterRedraw } from '~/utils'

definePageMeta({
  layout: 'wallet',
  backTo: (route) => `/wallets/${route.params.walletId}/debts`,
  sync: [
    'accounts',
    'categories',
    'labels',
    'debts',
    'records',
    'record_labels',
  ],
})

const route = useRoute()
const { t } = useI18n()
const failed = useErrorToast()
const notFound = useDebtNotFound()

// the global wallet middleware refuses a route whose walletId or debtId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)
const debtId = computed(() => route.params.debtId as string)

const { accounts, categories, labels, labelsByRecord, queries } =
  useWalletData(walletId)
const { debts, query } = useWalletDebts(walletId)

const records = liveIncrementalQuery(
  () =>
    db
      .select()
      .from(schema.records)
      .where(
        and(
          eq(schema.records.debtId, debtId.value),
          not(schema.records.deleted),
        ),
      )
      .orderBy(desc(schema.records.datetime)),
  schema.records.id,
)

const debtRecords = computed(() => records.rows.value ?? [])

const loading = useFirstSync(
  ['accounts', 'categories', 'labels', 'debts', 'records', 'record_labels'],
  query,
  records,
  queries.accounts,
)

const debt = computed(() =>
  debts.value.find((debt) => debt.id === debtId.value),
)

// a debt that is gone, or one of a wallet this device no longer holds, has nothing to show
watchEffect(() => {
  if (!loading.value && !debt.value) {
    void notFound(walletId.value)
  }
})

const balance = computed(() => moneyToNumber(debt.value?.balance ?? '0'))

const state = computed(() => {
  if (!debt.value || debt.value.closed || balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})

/**
 * What closing this debt does to what it still holds: writing off money lent, or letting go of money borrowed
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
const confirmingClose = ref(false)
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
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="!debt" class="h-24 w-full" />

    <template v-else>
      <h2 class="w-full text-lg font-medium">
        {{ $t(`pages.wallets-walletId-debts.${state}`) }}
      </h2>

      <DebtItem :debt="debt" />

      <div class="flex w-full gap-2 print:hidden">
        <UButton
          block
          icon="material-symbols:add-rounded"
          @click="repaying = true"
        >
          {{ $t('pages.wallets-walletId-debts-debtId.record') }}
        </UButton>
        <UButton
          block
          color="neutral"
          variant="soft"
          icon="material-symbols:edit-outline-rounded"
          @click="editing = true"
        >
          {{ $t('pages.wallets-walletId-debts-debtId.edit') }}
        </UButton>
      </div>

      <UButton
        block
        color="neutral"
        variant="soft"
        :icon="
          debt.closed
            ? 'material-symbols:folder-open-outline-rounded'
            : 'material-symbols:folder-zip-outline-rounded'
        "
        class="print:hidden"
        @click="confirmingClose = true"
      >
        {{ closeLabel }}
      </UButton>

      <RecordList
        :accounts="accounts"
        :categories="categories"
        :labels="labels"
        :labels-by-record="labelsByRecord"
        :records="debtRecords"
      />

      <DebtFormModal
        v-model:open="editing"
        :wallet-id="walletId"
        :accounts="accounts"
        :labels="labels"
        :debt="debt"
      />

      <DebtRecordFormModal
        v-model:open="repaying"
        :accounts="accounts"
        :labels="labels"
        :debt="debt"
      />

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
  </div>
</template>
