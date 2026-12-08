<script setup lang="ts">
import type { FilterKind } from '~/components/FilterBar.vue'
import type { DebtWithBalance } from '~/composables/useWalletDebts'
import { moneyToNumber } from '~/lib/money'
import { matchesSearch } from '~/utils'

definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const { accounts, query: accountsQuery } = useWalletAccounts(walletId)
const { categories } = useWalletCategories(walletId)
const { labels, query: labelsQuery } = useWalletLabels(walletId)
const { debts, query: debtsQuery } = useWalletDebts(walletId)

const loading = useFirstSync(
  ['accounts', 'categories', 'labels', 'debts', 'records'],
  debtsQuery,
  accountsQuery,
  labelsQuery,
)

const tab = computed(() => (route.query.tab === 'closed' ? 'closed' : 'open'))

/**
 * Returns true if the debt goes in the closed tab
 */
function isClosed(debt: DebtWithBalance) {
  // a debt with a zero balance reads as closed, even if it isn't
  return debt.closed || moneyToNumber(debt.balance) === 0
}

const inTab = computed(() =>
  debts.value.filter((debt) => isClosed(debt) === (tab.value === 'closed')),
)

const kind = ref<FilterKind>('all')
const text = ref('')
const sort = ref<'name' | 'recent'>('recent')

// a closed debt can have a zero balance, so it is neither borrowed nor lent
const kindItems = computed(() =>
  tab.value === 'open'
    ? [
        { value: 'all' as const, label: t('general.all') },
        {
          value: 'income' as const,
          label: t('pages.wallets-walletId-debts.borrowed'),
        },
        {
          value: 'expense' as const,
          label: t('pages.wallets-walletId-debts.lent'),
        },
      ]
    : undefined,
)

const sortItems = computed(() =>
  (['name', 'recent'] as const).map((value) => ({
    value,
    label: t(`general.sorts.${value}`),
  })),
)

const shown = computed(() =>
  inTab.value
    .filter((debt) =>
      matchesSearch(text.value, [
        debt.payee,
        debt.description,
        debt.balance.replace(/^-/, ''),
      ]),
    )
    .sort((one, other) =>
      sort.value === 'name'
        ? one.payee.localeCompare(other.payee)
        : (other.updatedAt ?? other.created).getTime() -
          (one.updatedAt ?? one.created).getTime(),
    ),
)

const lent = computed(() =>
  kind.value === 'income'
    ? []
    : shown.value.filter((debt) => moneyToNumber(debt.balance) < 0),
)
const borrowed = computed(() =>
  kind.value === 'expense'
    ? []
    : shown.value.filter((debt) => moneyToNumber(debt.balance) > 0),
)

const tabItems = computed(() =>
  (['open', 'closed'] as const).map((value) => ({
    value,
    label: t(`pages.wallets-walletId-debts.tabs.${value}`),
  })),
)

const choosing = ref(false)
useModalHistory(choosing)
const creating = ref(false)

const toast = useToast()

function fromNewRecord() {
  choosing.value = false
  creating.value = true
}

// the user links a record to a new debt from the record's form
async function fromExistingRecord() {
  choosing.value = false
  await navigateTo(`/wallets/${walletId.value}/records`)
  toast.add({
    title: t('pages.wallets-walletId-debts.pickRecordTitle'),
    description: t('pages.wallets-walletId-debts.pickRecordHelp'),
    color: 'info',
    icon: 'material-symbols:info-outline-rounded',
  })
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6 lg:max-w-2xl xl:max-w-4xl"
  >
    <h2 class="text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-debts.wallets-walletId-debts') }}
    </h2>

    <UTabs
      color="secondary"
      :content="false"
      :model-value="tab"
      :items="tabItems"
      class="w-full"
      @update:model-value="router.replace({ query: { tab: $event } })"
    />

    <template v-if="loading && debts.length === 0">
      <div class="flex justify-center">
        <USkeleton class="h-6 w-24" />
      </div>
      <ul class="w-full">
        <li class="p-2">
          <DebtSkeleton />
        </li>
        <li class="p-2">
          <DebtSkeleton />
        </li>
      </ul>
    </template>

    <p v-else-if="debts.length === 0" class="text-muted text-center italic">
      {{ $t('pages.wallets-walletId-debts.empty') }}
    </p>

    <p v-else-if="inTab.length === 0" class="text-muted text-center italic">
      {{ $t(`pages.wallets-walletId-debts.emptyTab.${tab}`) }}
    </p>

    <p
      v-else-if="
        tab === 'open'
          ? lent.length === 0 && borrowed.length === 0
          : shown.length === 0
      "
      class="text-muted text-center italic"
    >
      {{ $t('pages.wallets-walletId-debts.noMatch') }}
    </p>

    <template v-if="tab === 'open' && lent.length > 0">
      <h3 class="w-full text-center font-medium text-red-700 dark:text-red-400">
        {{ $t('pages.wallets-walletId-debts.lent') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="lent" />
    </template>

    <template v-if="tab === 'open' && borrowed.length > 0">
      <h3
        class="w-full text-center font-medium text-green-700 dark:text-green-400"
      >
        {{ $t('pages.wallets-walletId-debts.borrowed') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="borrowed" />
    </template>

    <template v-if="tab === 'closed' && shown.length > 0">
      <h3 class="w-full text-center font-medium">
        {{ $t('pages.wallets-walletId-debts.closed') }}
      </h3>
      <DebtList :wallet-id="walletId" :debts="shown" />
    </template>

    <UTooltip
      arrow
      :text="
        $t(
          accounts.length === 0
            ? 'general.requiresAccount'
            : 'pages.wallets-walletId-debts.createTooltip',
        )
      "
      class="w-full"
    >
      <UButton block :disabled="accounts.length === 0" @click="choosing = true">
        {{ $t('general.createDebt') }}
      </UButton>
    </UTooltip>

    <UModal v-model:open="choosing" :title="$t('general.createDebt')">
      <template #body>
        <div class="flex flex-col gap-3">
          <UTooltip
            arrow
            :text="$t('pages.wallets-walletId-debts.fromNewRecordTooltip')"
          >
            <UButton
              color="neutral"
              block
              variant="soft"
              leading-icon="material-symbols:add-rounded"
              @click="fromNewRecord"
            >
              {{ $t('pages.wallets-walletId-debts.fromNewRecord') }}
            </UButton>
          </UTooltip>
          <UTooltip
            arrow
            :text="$t('pages.wallets-walletId-debts.fromExistingRecordTooltip')"
          >
            <UButton
              color="neutral"
              block
              variant="soft"
              leading-icon="material-symbols:receipt-long-outline-rounded"
              @click="fromExistingRecord"
            >
              {{ $t('pages.wallets-walletId-debts.fromExistingRecord') }}
            </UButton>
          </UTooltip>
        </div>
      </template>
    </UModal>

    <RecordFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      new-debt
    />
  </div>

  <FilterBar
    v-model:kind="kind"
    v-model:text="text"
    v-model:sort="sort"
    :kinds="kindItems"
    :sorts="sortItems"
  />
</template>
