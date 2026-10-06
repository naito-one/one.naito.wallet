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
  // in theory, adding an entry to a debt that brings the balance to zero closes that debt
  // and the UI prevents reopening it
  // for sanity, we also show not closed but with a balance of zero as closed
  if (debt.value?.closed || balance.value === 0) {
    return 'closed'
  }
  return balance.value > 0 ? 'borrowed' : 'lent'
})
const stateLabel = computed(() =>
  debt.value
    ? t('pages.wallets-walletId-debts-debtId.state', {
        state: t(`pages.wallets-walletId-debts.${state.value}`),
      })
    : '',
)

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
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{
        $t('pages.wallets-walletId-debts-debtId.wallets-walletId-debts-debtId')
      }}
      {{ stateLabel }}
    </h2>

    <!-- create additional padding to align with records -->
    <!-- records need the padding for background on hover -->
    <div class="mb-4 w-full px-2">
      <DebtSkeleton v-if="!debt" />
      <DebtItem v-else :debt="debt" />
    </div>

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
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :labels-by-record="labelsByRecord"
      :records="debtRecords"
    />

    <ul class="fixed right-8 bottom-16 flex items-end gap-4">
      <li>
        <UTooltip
          :content="{ side: 'top' }"
          arrow
          :text="$t('general.addRecord')"
        >
          <UButton
            square
            class="rounded-full p-5 shadow-lg"
            @click="repaying = true"
            :disabled="!debt"
          >
            <UIcon class="text-lg" name="material-symbols:add-rounded" />
          </UButton>
        </UTooltip>
      </li>
      <li>
        <UTooltip
          :content="{ side: 'top' }"
          arrow
          :text="$t('general.editDebt')"
        >
          <UButton
            square
            color="secondary"
            class="rounded-full p-5 shadow-lg"
            @click="editing = true"
            :disabled="!debt"
          >
            <UIcon
              class="text-lg"
              name="material-symbols:edit-outline-rounded"
            />
          </UButton>
        </UTooltip>
      </li>
      <li>
        <UTooltip :content="{ side: 'top' }" arrow :text="closeLabel">
          <UButton
            square
            color="secondary"
            class="rounded-full p-5 shadow-lg"
            @click="confirmingClose = true"
            :disabled="!debt || balance === 0"
          >
            <UIcon
              class="text-lg"
              :name="
                debt?.closed
                  ? 'material-symbols:folder-open-outline-rounded'
                  : 'material-symbols:folder-zip-outline-rounded'
              "
            />
          </UButton>
        </UTooltip>
      </li>
    </ul>
  </div>

  <template v-if="debt">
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
</template>
