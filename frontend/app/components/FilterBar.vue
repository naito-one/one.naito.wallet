<script setup lang="ts" generic="Sort extends string">
import type { TabsItem } from '@nuxt/ui'
import {
  KIND_ICON_COLORS,
  KIND_ICONS,
  type FilterKind,
} from '~/lib/recordFilter'

// the bar at the bottom of a list, with its search and its main filters
// with a drawer, the other filters are in a sheet pulled up from the bar. A button at the end of the bar clears them

const props = defineProps<{
  /**
   * Kind tabs to show, in order. No tabs when left out
   */
  kinds?: { value: FilterKind; label: string }[]
  /**
   * Sort options to show, in order. No sort button when left out
   */
  sorts?: { value: Sort; label: string }[]
  /**
   * Placeholder and accessible name of the search box
   */
  placeholder?: string
  /**
   * Enables the clear button, shown only with a drawer
   */
  clearable?: boolean
  /**
   * The span picker shows fields beside its select. Below sm, the expanded picker then takes the room of the search and the clear button
   */
  spanCrowded?: boolean
}>()

const emit = defineEmits<{
  /**
   * The user pressed the clear button. The page then resets every filter except the span
   */
  clear: []
}>()

const slots = defineSlots<{
  /**
   * Span picker, at the start of the bar. Collapsed below sm while another control is expanded
   */
  span?(props: { collapsed: boolean; expand: () => void }): unknown
  /**
   * Filters shown in the drawer
   */
  drawer?(): unknown
}>()

/**
 * Kind of items to show
 */
const kind = defineModel<FilterKind>('kind')

/**
 * Text to search in the items. No search box when left out
 */
const text = defineModel<string>('text')

/**
 * Sort order of the list
 */
const sort = defineModel<Sort>('sort')

const { t } = useI18n()

// we update the text once the typing stops, because each update changes the URL and filters the list again
const search = ref(text.value ?? '')

// the page trims the text it keeps, so we only replace the box's text when the words differ. A space just typed would disappear otherwise
watch(text, (next = '') => {
  if (next !== search.value.trim()) {
    search.value = next
  }
})

// a debounced ref would miss the same text typed again just after the box was emptied, so we debounce the watcher instead
watchDebounced(
  search,
  (next) => {
    if (text.value !== undefined && next !== text.value) {
      text.value = next
    }
  },
  { debounce: 300 },
)

function clearSearch() {
  search.value = ''
  text.value = ''
}

// from sm, the clear button shows its label, so it needs no tooltip
const labelShown = useBreakpoint('sm')

function clear() {
  search.value = ''
  emit('clear')
}

// below sm, only one of the span, the kind tabs and the search box is shown in full. The others collapse to their icon
// the search starts expanded. Text typed in it is the only filter the user would not see otherwise
const expanded = ref<'span' | 'kind' | 'text'>('text')

// without a search box, the span takes its room on every screen
const spanGrows = computed(() => text.value === undefined)

// below sm, an expanded span folds the search and the clear button into one button, since the span needs the room
const moreShown = computed(
  () =>
    !labelShown.value &&
    props.spanCrowded &&
    expanded.value === 'span' &&
    !spanGrows.value &&
    !!slots.drawer,
)

// a filter is on whenever the clear button can clear something
const clearEnabled = computed(() => props.clearable || !!search.value)

const kindItems = computed(() =>
  (props.kinds ?? []).map(
    ({ value, label }) =>
      ({
        value,
        label,
        icon: KIND_ICONS[value],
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

const drawerOpen = ref(false)

const [DefineBar, ReuseBar] = createReusableTemplate()
</script>

<template>
  <DefineBar>
    <!-- the gaps between the controls let taps through to what is behind the bar -->
    <div
      class="pointer-events-none flex h-13 items-center gap-1 px-3 *:pointer-events-auto sm:gap-2 sm:px-6 xl:gap-4"
    >
      <div
        v-if="slots.span"
        class="min-w-0 shrink-0 transition-[flex-grow] duration-300 max-sm:basis-9 sm:w-80"
        :class="spanGrows ? 'grow' : expanded === 'span' && 'max-sm:grow'"
        @focusin="expanded = 'span'"
      >
        <slot
          name="span"
          :collapsed="!spanGrows && expanded !== 'span'"
          :expand="() => (expanded = 'span')"
        />
      </div>
      <!-- below sm, the tabs start from a square as wide as the bar's other buttons, not from the width of their content. Chrome doesn't update that content width while the tabs animate, so they would jump at the end -->
      <UTabs
        v-if="kindItems.length > 0"
        v-model="kind"
        color="secondary"
        :content="false"
        :items="kindItems"
        :ui="{ list: 'bg-default', indicator: 'duration-100' }"
        class="min-w-0 transition-[flex-grow] duration-300 max-sm:basis-9"
        :class="expanded === 'kind' && 'max-sm:grow'"
        @click="expanded = 'kind'"
        @focusin="expanded = 'kind'"
      >
        <template #leading="{ item }">
          <UTooltip arrow :text="item.label">
            <span class="flex px-4 py-1.5">
              <UIcon
                :name="item.icon"
                :class="[
                  'size-4',
                  kind !== item.value &&
                    KIND_ICON_COLORS[item.value as FilterKind],
                ]"
              />
            </span>
          </UTooltip>
        </template>
      </UTabs>
      <UInput
        v-if="text !== undefined"
        v-model="search"
        icon="material-symbols:search-rounded"
        :placeholder="placeholder ?? $t('general.search')"
        :aria-label="placeholder ?? $t('general.search')"
        class="min-w-0 grow basis-9 transition-[flex-grow,flex-basis,opacity,margin] duration-300"
        :class="[
          expanded !== 'text' && 'max-sm:grow-0',
          // folded, the box shrinks to nothing and its gap goes with it
          moreShown && 'pointer-events-none -me-1 basis-0 opacity-0',
        ]"
        :inert="moreShown"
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
          trailing: expanded !== 'text' && 'max-sm:hidden',
        }"
        @focus="expanded = 'text'"
      >
        <template v-if="search" #trailing>
          <IconButton
            :label="$t('components.filterBar.clearSearch')"
            icon="material-symbols:close-rounded"
            color="neutral"
            variant="ghost"
            size="sm"
            class="p-0"
            @click="clearSearch"
          />
        </template>
      </UInput>
      <UTooltip
        v-if="sorts && sort !== undefined"
        arrow
        :text="$t('components.filterBar.sort')"
      >
        <!-- the tooltip needs one element to attach to, and the select renders two -->
        <div class="flex shrink-0">
          <TouchSelect
            v-model="sort"
            :items="sorts"
            :aria-label="$t('components.filterBar.sort')"
            color="neutral"
            variant="outline"
            leading-icon="material-symbols:sort-by-alpha-rounded"
            trailing-icon=""
            :content="{ align: 'end' }"
            class="size-9"
            :ui="{
              // the sheet behind the bar is elevated already
              base: 'h-full px-0 bg-default',
              leading: 'inset-x-0 justify-center ps-0',
              leadingIcon: 'text-default',
              content: 'w-max',
            }"
          >
            <template #default>&#8203;</template>
          </TouchSelect>
        </div>
      </UTooltip>
      <!-- the more button sits on the clear button, and the search folds into it -->
      <div v-if="slots.drawer" class="grid shrink-0 *:[grid-area:1/1]">
        <!-- below sm, only the icon shows -->
        <IconButton
          :label="$t('components.filterBar.clear')"
          :tooltip="{ disabled: labelShown }"
          color="warning"
          variant="soft"
          icon="material-symbols:filter-list-off-rounded"
          class="transition-opacity duration-300 max-sm:size-9 max-sm:justify-center max-sm:p-0"
          :class="moreShown && 'opacity-0'"
          :inert="moreShown"
          :disabled="!clearEnabled"
          @click="clear"
        >
          <span class="max-sm:hidden">{{
            $t('components.filterBar.clear')
          }}</span>
        </IconButton>
        <!-- in the warning colour while a filter is on, like the clear button it stands for -->
        <IconButton
          :label="$t('components.filterBar.more')"
          :color="clearEnabled ? 'warning' : 'neutral'"
          variant="subtle"
          icon="material-symbols:more-horiz"
          class="size-9 justify-center p-0 transition-opacity duration-300 sm:hidden"
          :class="!moreShown && 'opacity-0'"
          :inert="!moreShown"
          @click="expanded = 'text'"
        />
      </div>
    </div>
  </DefineBar>

  <BottomSheet
    v-if="slots.drawer"
    v-model:open="drawerOpen"
    class="w-stretch inset-y-0 z-40 print:hidden"
    :handle-label="t('components.filterBar.filters')"
  >
    <template #peek>
      <ReuseBar />
    </template>
    <div class="px-3 pt-1 pb-3">
      <slot name="drawer" />
    </div>
  </BottomSheet>
  <!-- without a drawer, the bar sits on a sheet like the drawer's peek, with no handle since nothing opens -->
  <div v-else class="w-stretch fixed bottom-0 z-40 print:hidden">
    <div
      class="bg-elevated mx-auto max-w-5xl rounded-t-xl pt-1.5 pb-(--safe-bottom)"
    >
      <ReuseBar />
    </div>
  </div>
</template>
