<script setup lang="ts">
import type { TabsItem } from '@nuxt/ui'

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

const kindIcons = {
  all: 'material-symbols:filter-alt-off-outline-rounded',
  income: 'material-symbols:add-rounded',
  expense: 'material-symbols:remove-rounded',
  transfer: 'material-symbols:swap-horiz-rounded',
}

// same colours as Money
const kindIconColors = {
  all: '',
  income: 'text-green-700 dark:text-green-400',
  expense: 'text-red-700 dark:text-red-400',
  transfer: '',
}

// below sm, only one of the kind tabs and the search box is shown in full. The other one collapses to its icon
const expanded = ref<'kind' | 'text'>('text')

const kindItems = computed(() =>
  (['all', 'income', 'expense', 'transfer'] as const).map(
    (value) =>
      ({
        value,
        label: t(`components.plannedFilterBar.kinds.${value}`),
        icon: kindIcons[value],
        ui: {
          label: 'sr-only',
          // the padding is on the tooltip's span, so hovering anywhere on the tab shows the tooltip
          trigger: [
            'max-w-24 justify-center overflow-hidden p-0 transition-[max-width,opacity,color] duration-300',
            expanded.value !== 'kind' &&
              kind.value !== value &&
              'max-sm:max-w-0 max-sm:opacity-0',
          ],
        },
      }) satisfies TabsItem,
  ),
)

const sorting = ref(false)

function chooseSort(value: typeof sort.value) {
  sort.value = value
  sorting.value = false
}

const sortItems = computed(() =>
  (['name', 'next'] as const).map((value) => ({
    value,
    label: t(`components.plannedFilterBar.sorts.${value}`),
  })),
)
</script>

<template>
  <div
    class="w-stretch fixed bottom-0 flex items-center gap-4 p-1.5 print:hidden"
  >
    <UTabs
      v-model="kind"
      color="secondary"
      :content="false"
      :items="kindItems"
      :ui="{ indicator: 'duration-100' }"
      class="min-w-0 transition-[flex-grow] duration-300"
      :class="expanded === 'kind' && 'max-sm:grow'"
      @click="expanded = 'kind'"
      @focusin="expanded = 'kind'"
    >
      <template #leading="{ item }">
        <UTooltip arrow :text="item.label">
          <span class="flex px-4 py-2">
            <UIcon
              :name="item.icon"
              :class="[
                'size-4',
                kind !== item.value && kindIconColors[item.value],
              ]"
            />
          </span>
        </UTooltip>
      </template>
    </UTabs>
    <UInput
      v-model="text"
      icon="material-symbols:search-rounded"
      :placeholder="$t('general.search')"
      class="bg-default min-w-0 grow basis-9 transition-[flex-grow] duration-300"
      :class="expanded !== 'text' && 'max-sm:grow-0'"
      :ui="{
        leading: [
          'pointer-events-none transition-[padding] duration-300',
          expanded !== 'text' && 'max-sm:ps-2',
        ],
        // collapsed, the box is as wide as it is tall and shows only the icon
        base: [
          'transition-[padding,color] duration-300',
          expanded !== 'text' &&
            'max-sm:px-0 max-sm:text-transparent max-sm:placeholder:text-transparent',
        ],
      }"
      @focus="expanded = 'text'"
    />
    <UPopover v-model:open="sorting" arrow :content="{ align: 'end' }">
      <IconButton
        :label="$t('components.plannedFilterBar.sort')"
        square
        color="neutral"
        variant="soft"
      >
        <UIcon name="material-symbols:sort-by-alpha-rounded" />
      </IconButton>

      <template #content>
        <ul class="w-56 p-1">
          <li v-for="item of sortItems" :key="item.value">
            <button
              type="button"
              class="hover:bg-elevated w-full rounded-md p-2 text-left"
              :class="{ 'bg-elevated font-medium': item.value === sort }"
              @click="chooseSort(item.value)"
            >
              {{ item.label }}
            </button>
          </li>
        </ul>
      </template>
    </UPopover>
  </div>
</template>
