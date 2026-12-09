<script setup lang="ts" generic="Sort extends string">
import type { TabsItem } from '@nuxt/ui'

export type FilterKind = 'all' | 'income' | 'expense' | 'transfer'

const props = defineProps<{
  /**
   * Kind tabs to show, in order. No tabs when left out
   */
  kinds?: { value: FilterKind; label: string }[]
  /**
   * Sort options to show, in order. No sort button when left out
   */
  sorts?: { value: Sort; label: string }[]
}>()

/**
 * Kind of items to show
 */
const kind = defineModel<FilterKind>('kind')

/**
 * Text to search in the items
 */
const text = defineModel<string>('text', { required: true })

/**
 * Sort order of the list
 */
const sort = defineModel<Sort>('sort')

const kindIcons = {
  all: 'material-symbols:filter-alt-off-outline-rounded',
  income: 'material-symbols:add-rounded',
  expense: 'material-symbols:remove-rounded',
  transfer: 'material-symbols:sync-alt-rounded',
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
  (props.kinds ?? []).map(
    ({ value, label }) =>
      ({
        value,
        label,
        icon: kindIcons[value],
        ui: {
          label: 'sr-only',
          // the padding is on the tooltip's span, so hovering anywhere on the tab shows the tooltip
          // below sm, the tabs share the list by their grow alone. a hidden tab's grow goes to 0 on the same timing as the grow of the whole tabs, so the shown tab shrinks without growing first
          trigger: [
            'justify-center overflow-hidden p-0 max-sm:basis-0 transition-[flex-grow,opacity,color] duration-300',
            expanded.value !== 'kind' &&
              kind.value !== value &&
              'max-sm:grow-0 max-sm:opacity-0',
          ],
        },
      }) satisfies TabsItem,
  ),
)

const touch = useTouch()
const sorting = ref(false)
// on a touch screen, the sort options open as a list in a modal instead of the popover
const listingSorts = ref(false)

const popoverOpen = computed({
  get: () => sorting.value,
  set: (open) => {
    if (open && touch.value) {
      listingSorts.value = true
      return
    }
    sorting.value = open
  },
})

function chooseSort(value: Sort) {
  sort.value = value
  sorting.value = false
}
</script>

<template>
  <div
    class="w-stretch pointer-events-none fixed bottom-(--safe-bottom) flex h-13 items-center gap-4 p-1.5 *:pointer-events-auto print:hidden"
  >
    <!-- below sm, the tabs start from the width of one tab, not from the width of their content. Chrome doesn't update that content width while the tabs animate, so they would jump at the end -->
    <UTabs
      v-if="kindItems.length > 0"
      v-model="kind"
      color="secondary"
      :content="false"
      :items="kindItems"
      :ui="{ indicator: 'duration-100' }"
      class="min-w-0 transition-[flex-grow] duration-300 max-sm:basis-14"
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
                kind !== item.value && kindIconColors[item.value as FilterKind],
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
      class="min-w-0 grow basis-9 transition-[flex-grow] duration-300"
      :class="expanded !== 'text' && 'max-sm:grow-0'"
      :ui="{
        leading: [
          'pointer-events-none transition-[padding] duration-300',
          expanded !== 'text' && 'max-sm:ps-2',
        ],
        // collapsed, the box is as wide as it is tall and shows only the icon
        base: [
          'transition-[padding,color] duration-300 bg-default',
          expanded !== 'text' &&
            'max-sm:px-0 max-sm:text-transparent max-sm:placeholder:text-transparent',
        ],
      }"
      @focus="expanded = 'text'"
    />
    <UPopover
      v-if="sorts"
      v-model:open="popoverOpen"
      arrow
      :content="{ align: 'end' }"
    >
      <IconButton
        :label="$t('components.filterBar.sort')"
        square
        color="neutral"
        variant="soft"
        icon="material-symbols:sort-by-alpha-rounded"
      />

      <template #content>
        <ul class="w-56 p-1">
          <li v-for="item of sorts" :key="item.value">
            <button
              type="button"
              class="hover:bg-elevated w-full rounded-md p-2 text-start"
              :class="{ 'bg-elevated font-medium': item.value === sort }"
              @click="chooseSort(item.value)"
            >
              {{ item.label }}
            </button>
          </li>
        </ul>
      </template>
    </UPopover>
    <SelectModal
      v-if="sorts && sort !== undefined"
      v-model="sort"
      v-model:open="listingSorts"
      :items="sorts"
      :title="$t('components.filterBar.sort')"
    />
  </div>
</template>
