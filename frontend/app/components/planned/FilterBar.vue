<script setup lang="ts">
// TODO: placeholder design
import type { SelectItem } from '@nuxt/ui'

/**
 * Kind of planned payments to show
 */
const kind = defineModel<'all' | 'income' | 'expense' | 'transfer'>('kind', {
  required: true,
})

/**
 * Text to search in names and descriptions
 */
const text = defineModel<string>('text', { required: true })

/**
 * Sort order of the list
 */
const sort = defineModel<'name' | 'next'>('sort', { required: true })

const { t } = useI18n()

const kindItems = computed<SelectItem[]>(() =>
  (['all', 'income', 'expense', 'transfer'] as const).map((value) => ({
    value,
    label: t(`components.plannedFilterBar.kinds.${value}`),
  })),
)

const sortItems = computed<SelectItem[]>(() =>
  (['name', 'next'] as const).map((value) => ({
    value,
    label: t(`components.plannedFilterBar.sorts.${value}`),
  })),
)
</script>

<template>
  <div
    class="bg-default border-default fixed bottom-0 left-0 flex w-full items-center gap-2 border-t p-2 print:hidden"
  >
    <USelect v-model="kind" :items="kindItems" class="w-32 shrink-0" />
    <UInput
      v-model="text"
      icon="material-symbols:search-rounded"
      :placeholder="$t('general.search')"
      class="grow"
    />
    <USelect v-model="sort" :items="sortItems" class="w-36 shrink-0" />
  </div>
</template>
