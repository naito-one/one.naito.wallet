<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'
import * as schema from '~/db/schema'
import { TRANSFERS } from '~/lib/categories'
import {
  KIND_ICON_COLORS,
  KIND_ICONS,
  OUTSIDE,
  type FilterKind,
  type RecordFilter,
  type RecordFilterControl,
} from '~/lib/recordFilter'

// the filters a user picks from a list, such as in the filter bar's drawer. The search box belongs to the caller

const props = defineProps<{
  accounts: schema.Account[]
  categories: schema.Category[]
  labels: schema.Label[]
  filter: RecordFilter
  /**
   * Controls to show. A 'text' control is left to the caller
   */
  controls: RecordFilterControl[]
  /**
   * Offer Outside among the accounts, for lists holding transfers
   */
  outside?: boolean
}>()

const emit = defineEmits<{
  /**
   * Filter fields the user changed
   */
  update: [patch: Partial<RecordFilter>]
}>()

const { t } = useI18n()

const shown = computed(() => new Set(props.controls))

const kindItems = computed<TabsItem[]>(() =>
  (['all', 'income', 'expense', 'transfer'] as const).map((value) => ({
    value,
    label: t(`components.recordFilter.kinds.${value}`),
    icon: KIND_ICONS[value],
  })),
)

const accountItems = computed(() => [
  ...props.accounts.map((account) => ({
    value: account.id,
    label: account.name,
  })),
  ...(props.outside ? [{ value: OUTSIDE, label: t('general.outside') }] : []),
])

// the transfers tab already shows the transfers
const categoryItems = computed(() =>
  shown.value.has('kind')
    ? props.categories.filter((category) => category.key !== TRANSFERS)
    : props.categories,
)
</script>

<template>
  <!-- in a wide container, the four controls take two rows of two -->
  <div class="@container w-full">
    <div class="grid gap-2 @2xl:grid-cols-2">
      <UTabs
        v-if="shown.has('kind')"
        :model-value="filter.kind"
        color="secondary"
        :content="false"
        :items="kindItems"
        :aria-label="$t('components.recordFilter.kind')"
        :ui="{ list: 'bg-default', label: 'max-sm:sr-only' }"
        @update:model-value="emit('update', { kind: $event as FilterKind })"
      >
        <template #leading="{ item }">
          <UIcon
            :name="item.icon!"
            :class="[
              'size-4 shrink-0',
              filter.kind !== item.value &&
                KIND_ICON_COLORS[item.value as FilterKind],
            ]"
          />
        </template>
      </UTabs>

      <ItemPicker
        v-if="shown.has('accounts')"
        multiple
        :model-value="filter.accountIds"
        :items="accountItems"
        :title="$t('components.recordFilter.accounts')"
        @update:model-value="emit('update', { accountIds: $event })"
      />

      <CategoryPicker
        v-if="shown.has('categories')"
        multiple
        :model-value="filter.categoryIds"
        :categories="categoryItems"
        :title="$t('components.recordFilter.categories')"
        :placeholder="$t('components.recordFilter.categories')"
        @update:model-value="emit('update', { categoryIds: $event })"
      />

      <LabelPicker
        v-if="shown.has('labels')"
        :model-value="filter.labelIds"
        :labels="labels"
        :placeholder="$t('components.recordFilter.labels')"
        @update:model-value="emit('update', { labelIds: $event })"
      />
    </div>
  </div>
</template>
