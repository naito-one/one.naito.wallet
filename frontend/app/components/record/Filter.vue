<script setup lang="ts">
import * as schema from '~/db/schema'
import { categoryAncestors } from '~/lib/categories'
import {
  clearedRecordFilter,
  EVERY_RECORD_FILTER_CONTROL,
  recordFilterActive,
  type RecordFilter,
  type RecordFilterControl,
  type RecordSign,
} from '~/lib/recordFilter'

// TODO: placeholder design. categories should use a multi-select CategoryTree
const props = withDefaults(
  defineProps<{
    accounts: schema.Account[]
    categories: schema.Category[]
    labels: schema.Label[]
    filter: RecordFilter
    /**
     * Controls to show. The clear button shows whenever any filter is set, even a hidden one
     */
    controls?: RecordFilterControl[]
  }>(),
  { controls: () => EVERY_RECORD_FILTER_CONTROL },
)

const emit = defineEmits<{
  /**
   * Filter fields the user changed
   */
  update: [patch: Partial<RecordFilter>]
}>()

const { t } = useI18n()

// the filter follows once the typing stops, because changing it updates the URL and runs the query
const text = ref(props.filter.text)
const settled = refDebounced(text, 300)

watch(
  () => props.filter.text,
  (next) => {
    text.value = next
  },
)

watch(settled, (next) => {
  if (next !== props.filter.text) {
    emit('update', { text: next })
  }
})

const accountItems = computed(() =>
  props.accounts.map((account) => ({
    value: account.id,
    label: account.name,
  })),
)

const categoriesById = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

/**
 * Every category, named by its full path, because names aren't unique
 */
const categoryItems = computed(() =>
  props.categories.map((category) => ({
    value: category.id,
    label: categoryAncestors(categoriesById.value, category.id)
      .reverse()
      .map((step) => step.name)
      .join(' › '),
    icon: category.icon,
  })),
)

// typed, otherwise the select emits a plain string
const signItems = computed<{ value: RecordSign | null; label: string }[]>(
  () => [
    { value: null, label: t('components.recordFilter.anySign') },
    { value: 'income', label: t('components.recordFilter.income') },
    { value: 'expense', label: t('components.recordFilter.expense') },
  ],
)

const labelItems = computed(() =>
  props.labels.map((label) => ({ value: label.id, label: label.name })),
)

const shown = computed(() => new Set(props.controls))

const active = computed(() => recordFilterActive(props.filter))
</script>

<template>
  <div class="mb-4 flex w-full flex-wrap items-center gap-2">
    <UInput
      v-if="shown.has('text')"
      v-model="text"
      class="w-full sm:w-auto sm:grow"
      icon="material-symbols:search-rounded"
      :placeholder="$t('components.recordFilter.search')"
      :aria-label="$t('components.recordFilter.search')"
    />

    <USelectMenu
      v-if="shown.has('accounts')"
      :model-value="filter.accountIds"
      :items="accountItems"
      value-key="value"
      multiple
      class="w-full sm:w-44"
      :placeholder="$t('components.recordFilter.accounts')"
      :aria-label="$t('components.recordFilter.accounts')"
      @update:model-value="emit('update', { accountIds: $event })"
    />

    <USelectMenu
      v-if="shown.has('categories')"
      :model-value="filter.categoryIds"
      :items="categoryItems"
      value-key="value"
      multiple
      class="w-full sm:w-44"
      :placeholder="$t('components.recordFilter.categories')"
      :aria-label="$t('components.recordFilter.categories')"
      @update:model-value="emit('update', { categoryIds: $event })"
    />

    <USelectMenu
      v-if="shown.has('labels')"
      :model-value="filter.labelIds"
      :items="labelItems"
      value-key="value"
      multiple
      class="w-full sm:w-44"
      :placeholder="$t('components.recordFilter.labels')"
      :aria-label="$t('components.recordFilter.labels')"
      @update:model-value="emit('update', { labelIds: $event })"
    >
      <template #empty>{{ $t('general.noLabels') }}</template>
    </USelectMenu>

    <USelect
      v-if="shown.has('sign')"
      :model-value="filter.sign"
      :items="signItems"
      class="w-full sm:w-36"
      :aria-label="$t('components.recordFilter.sign')"
      @update:model-value="emit('update', { sign: $event })"
    />

    <UButton
      v-if="active"
      color="neutral"
      variant="soft"
      icon="material-symbols:close-rounded"
      @click="emit('update', clearedRecordFilter())"
    >
      {{ $t('components.recordFilter.clear') }}
    </UButton>
  </div>
</template>
