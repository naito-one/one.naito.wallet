<script setup lang="ts">
import type { FilterKind } from '~/lib/recordFilter'
import { isDebtClosed } from '~/composables/useWalletDebts'
import { moneyToNumber } from '~/lib/money'
import { matchesSearch } from '~/utils'
import type * as schema from '~/db/schema'
import { loadSplittableRecords } from '~/lib/records'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const {
  accounts,
  accountsById,
  categories,
  categoriesById,
  labels,
  labelsByRecord,
  queries,
} = useWalletData(walletId)
const accountsQuery = queries.accounts
const labelsQuery = queries.labels
const { debts, query: debtsQuery } = useWalletDebts(walletId)

const loading = useFirstSync(
  ['accounts', 'categories', 'labels', 'debts', 'records'],
  debtsQuery,
  accountsQuery,
  labelsQuery,
)

const tab = useQueryParam('tab', 'open', ['open', 'closed'] as const)

const inTab = computed(() =>
  debts.value.filter((debt) => isDebtClosed(debt) === (tab.value === 'closed')),
)

const kind = useQueryParam<FilterKind>('kind', 'all', [
  'all',
  'income',
  'expense',
])
const text = useQueryParam('q', '')
const sort = useQueryParam('sort', 'recent', ['name', 'recent'] as const)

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
    .sort(
      (one, other) =>
        (sort.value === 'name'
          ? one.payee.localeCompare(other.payee, locale.value)
          : (other.updatedAt ?? other.created).getTime() -
            (one.updatedAt ?? one.created).getTime()) ||
        one.id.localeCompare(other.id),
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
const lending = ref(false)

type Direction = 'owesMe' | 'iOwe'

/**
 * Buttons of the create modal that split a payment. Each one starts the form with a share in its direction
 */
const shareEntries = [
  {
    direction: 'owesMe',
    icon: 'material-symbols:call-split-rounded',
    label: 'split',
    tooltip: 'splitTooltip',
  },
  {
    direction: 'iOwe',
    icon: 'material-symbols:volunteer-activism-outline-rounded',
    label: 'paidForMe',
    tooltip: 'paidForMeTooltip',
  },
] as const

/**
 * Records the picker offers, loaded when it opens
 */
const splittable = ref<schema.Record[]>([])
/**
 * Direction of the entry whose record picker is open
 */
const picking = ref<Direction | null>(null)
/**
 * Payment the form splits, and the direction of its first share. `record` is null for a new payment
 */
const sharing = ref<{
  direction: Direction
  record: schema.Record | null
} | null>(null)
const sharingOpen = useTargetModal(sharing)

useTip(
  'debts-open',
  () => [
    {
      target: 'debt-item',
      title: t('pages.wallets-walletId-debts.openTip.title'),
      body: t('pages.wallets-walletId-debts.openTip.body'),
    },
  ],
  () => shown.value.length > 0,
)
useTip(
  'debts-form',
  () => [
    {
      target: 'record-kinds',
      title: t('pages.wallets-walletId-debts.formTip.title'),
      body: t('pages.wallets-walletId-debts.formTip.body'),
    },
  ],
  () => lending.value || sharingOpen.value,
)

const pickerItems = computed(() =>
  splittable.value
    .filter((record) => accountsById.value.has(record.accountId))
    .map((record) => ({
      value: record.id,
      label:
        record.payee ||
        record.description ||
        categoriesById.value.get(record.categoryId)?.name ||
        '',
      description: record.payee ? record.description : null,
      record,
    })),
)

function lend() {
  choosing.value = false
  lending.value = true
}

watch(picking, async (direction) => {
  if (direction) {
    splittable.value = await loadSplittableRecords(walletId.value)
  }
})

/**
 * Open the form splitting the record of `id`, or a new payment when `id` is null
 */
function share(direction: Direction, id: string | null) {
  picking.value = null
  choosing.value = false
  sharing.value = {
    direction,
    record: splittable.value.find((record) => record.id === id) ?? null,
  }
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
      @update:model-value="tab = $event as 'open' | 'closed'"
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

    <!-- the span takes the taps a disabled button ignores, so they open the tooltip -->
    <TapTooltip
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
      <span class="flex">
        <UButton
          block
          :disabled="accounts.length === 0"
          class="disabled:pointer-events-none"
          @click="choosing = true"
        >
          {{ $t('general.createDebt') }}
        </UButton>
      </span>
    </TapTooltip>

    <UModal v-model:open="choosing" :title="$t('general.createDebt')">
      <template #body>
        <div class="flex flex-col gap-3">
          <UTooltip
            arrow
            :text="$t('pages.wallets-walletId-debts.lendTooltip')"
          >
            <UButton
              color="neutral"
              block
              variant="soft"
              leading-icon="material-symbols:handshake-outline-rounded"
              @click="lend"
            >
              {{ $t('pages.wallets-walletId-debts.lend') }}
            </UButton>
          </UTooltip>
          <ItemPicker
            v-for="entry in shareEntries"
            :key="entry.direction"
            :open="picking === entry.direction"
            :model-value="sharing?.record?.id ?? null"
            :items="pickerItems"
            :title="$t('pages.wallets-walletId-debts.pickRecord')"
            width="w-(--reka-popover-trigger-width)"
            @update:open="picking = $event ? entry.direction : null"
            @update:model-value="share(entry.direction, $event)"
          >
            <template #item="{ item }">
              <RecordItem
                :record="item.record"
                :account="accountsById.get(item.record.accountId)!"
                :category="categoriesById.get(item.record.categoryId)"
                :labels="labelsByRecord.get(item.record.id) ?? []"
              />
            </template>
            <template #before>
              <button
                type="button"
                class="hover:bg-elevated mb-1 flex min-h-16 w-full cursor-pointer items-center gap-4 rounded-md p-2 text-start font-medium"
                @click="share(entry.direction, null)"
              >
                <!-- sized like a record's category icon, so the row lines up with the records under it -->
                <span class="flex size-10 shrink-0 items-center justify-center">
                  <UIcon name="material-symbols:add-rounded" class="size-6" />
                </span>
                {{ $t('pages.wallets-walletId-debts.newPayment') }}
              </button>
            </template>
            <UTooltip
              arrow
              :text="$t(`pages.wallets-walletId-debts.${entry.tooltip}`)"
            >
              <UButton
                color="neutral"
                block
                variant="outline"
                :leading-icon="entry.icon"
              >
                {{ $t(`pages.wallets-walletId-debts.${entry.label}`) }}
              </UButton>
            </UTooltip>
          </ItemPicker>
        </div>
      </template>
    </UModal>

    <RecordFormModal
      v-model:open="lending"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="null"
      :record-labels="[]"
      new-debt
    />

    <RecordFormModal
      v-model:open="sharingOpen"
      :wallet-id="walletId"
      :accounts="accounts"
      :categories="categories"
      :labels="labels"
      :debts="debts"
      :record="sharing?.record ?? null"
      :record-labels="
        sharing?.record ? (labelsByRecord.get(sharing.record.id) ?? []) : []
      "
      :with-share="sharing?.direction"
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
