<script
  setup
  lang="ts"
  generic="
    Item extends {
      value: string
      label: string
      description?: string | null
      group?: string
    },
    Multiple extends boolean = false
  "
>
// an item's description shows under its label, and the search matches it too
// items of a group come one after the other, under a separator and a heading with the group's name. A group named '' gets no heading
import { matchesSearch } from '~/utils'

const props = defineProps<{
  items: Item[]
  /**
   * Title of the modal, and label of the default button while nothing is picked
   */
  title: string
  disabled?: boolean
  /**
   * Whether several items can be picked. The picker then stays open until the user is done
   */
  multiple?: Multiple
  /**
   * Label of a choice above the items that picks none of them. Without it, a picked item can only be swapped for another
   */
  noneLabel?: string
  /**
   * Get the items matching the search, in order. Defaults to those whose label or description contains it
   */
  filter?: (items: Item[], search: string) => Item[]
  /**
   * Width class of the popover, `w-72` by default. `w-(--reka-popover-trigger-width)` makes it as wide as the button that opens it
   */
  width?: string
  /**
   * Whether the `after` slot offers to create an item from the search. The search field then says so
   */
  creates?: boolean
  /**
   * Outline the default button in red, such as when a required pick is missing
   */
  invalid?: boolean
}>()

const selected = defineModel<Multiple extends true ? string[] : string | null>({
  required: true,
})

defineSlots<{
  /**
   * The button that opens the picker. Defaults to a field showing what is picked
   */
  default?: (props: { picked: Item[] }) => unknown
  /**
   * The content of the default button. Defaults to `label`, the picked item's label or how many are picked
   */
  label?: (props: { picked: Item[]; label: string }) => unknown
  /**
   * The content of an item's row. Defaults to its label and description
   */
  item?: (props: { item: Item }) => unknown
  /**
   * Above the items, inside the list, such as a row starting something new instead of picking an item
   */
  before?: () => unknown
  /**
   * Below the items, such as an option to create one. `choose` acts like a click on the item of that value
   */
  after?: (props: {
    search: string
    choose: (value: string) => void
  }) => unknown
}>()

const { t } = useI18n()

// Vue can't tell a generic prop is a boolean, so a bare `multiple` attribute arrives as an empty string
const many = computed(
  () => props.multiple === true || (props.multiple as unknown) === '',
)

const open = defineModel<boolean>('open', { default: false })
const search = ref('')
const scroller = useTemplateRef<HTMLElement>('scroller')

const values = computed<string[]>(() => {
  const value = selected.value as string[] | string | null
  if (Array.isArray(value)) {
    return value
  }
  return value ? [value] : []
})

const byValue = computed(
  () => new Map(props.items.map((item) => [item.value, item])),
)

const picked = computed(() =>
  values.value.flatMap((value) => byValue.value.get(value) ?? []),
)

const shown = computed(() =>
  props.filter
    ? props.filter(props.items, search.value)
    : props.items.filter((item) =>
        matchesSearch(search.value, [item.label, item.description]),
      ),
)

/**
 * What goes above each shown item whose group differs from the item before it: a separator unless it comes first, and the group's name
 */
const dividers = computed(
  () =>
    new Map(
      shown.value.flatMap((item, index) =>
        item.group !== shown.value[index - 1]?.group &&
        (index > 0 || item.group)
          ? [
              [
                item.value,
                { separator: index > 0, heading: item.group },
              ] as const,
            ]
          : [],
      ),
    ),
)

/**
 * Items picked while the picker is open, with `multiple`
 */
const draft = ref<string[]>([])

const checked = computed(() => new Set(many.value ? draft.value : values.value))

const modalHistory = useNuxtApp().$modalHistory

// in the modal, we commit once its history entry is gone, so a caller writing the selection to the URL doesn't write it to that entry
watch(open, async (value) => {
  if (value) {
    search.value = ''
    draft.value = values.value
    return
  }
  if (!many.value) {
    return
  }
  await modalHistory.idle()
  selected.value = draft.value as typeof selected.value
})

function choose(value: string) {
  if (!many.value) {
    selected.value = value as typeof selected.value
    open.value = false
    return
  }
  draft.value = draft.value.includes(value)
    ? draft.value.filter((one) => one !== value)
    : [...draft.value, value]
}

function chooseNone() {
  selected.value = null as typeof selected.value
  open.value = false
}

const buttonLabel = computed(() => {
  if (picked.value.length > 1) {
    return t('components.itemPicker.count', picked.value.length)
  }
  return picked.value[0]?.label ?? props.noneLabel ?? props.title
})
</script>

<template>
  <PopoverModal
    v-model:open="open"
    :title="title"
    :popover-class="width ?? 'w-72'"
  >
    <slot :picked="picked">
      <UButton
        color="neutral"
        variant="outline"
        block
        :disabled="disabled"
        trailing-icon="material-symbols:keyboard-arrow-down-rounded"
        :class="[
          'outline-primary/25 focus-visible:ring-primary [anchor-name:--field]',
          { 'text-dimmed': picked.length === 0, 'ring-error': invalid },
        ]"
      >
        <span class="min-w-0 grow text-start wrap-break-word">
          <slot name="label" :picked="picked" :label="buttonLabel">{{
            buttonLabel
          }}</slot>
        </span>
      </UButton>
    </slot>

    <template #body>
      <UInput
        v-model="search"
        icon="material-symbols:search-rounded"
        :placeholder="
          creates ? $t('general.searchOrCreate') : $t('general.search')
        "
        :aria-label="
          creates ? $t('general.searchOrCreate') : $t('general.search')
        "
        class="w-full"
      />
      <div ref="scroller" class="max-h-[50vh] min-h-0 overflow-y-auto">
        <slot name="before" />
        <button
          v-if="noneLabel && !many && !search"
          type="button"
          class="hover:bg-elevated mb-1 w-full cursor-pointer rounded-md p-2 text-start"
          :class="{ 'bg-elevated': values.length === 0 }"
          @click="chooseNone"
        >
          {{ noneLabel }}
        </button>
        <!-- 40 is the height of an item without a description -->
        <VirtualList
          v-slot="{ item }"
          :items="shown"
          :key-of="(item) => item.value"
          :scroller="scroller"
          :estimate-size="40"
          :gap="4"
        >
          <div v-if="dividers.get(item.value)">
            <div
              v-if="dividers.get(item.value)!.separator"
              class="border-default mx-1 my-1 border-t"
            />
            <p
              v-if="dividers.get(item.value)!.heading"
              class="text-highlighted px-2 pt-1 pb-1 text-xs font-semibold"
            >
              {{ dividers.get(item.value)!.heading }}
            </p>
          </div>
          <button
            type="button"
            class="hover:bg-elevated flex w-full cursor-pointer items-center gap-2 rounded-md p-2 text-start"
            :class="{ 'bg-elevated': checked.has(item.value) }"
            :aria-pressed="many ? checked.has(item.value) : undefined"
            @click="choose(item.value)"
          >
            <span class="min-w-0 grow wrap-break-word">
              <slot name="item" :item="item">
                {{ item.label }}
                <span
                  v-if="item.description"
                  class="text-muted block text-sm font-normal"
                >
                  {{ item.description }}
                </span>
              </slot>
            </span>
            <!-- hidden rather than left out, so checking an item doesn't wrap its label -->
            <UIcon
              v-if="many"
              name="material-symbols:check-rounded"
              class="size-5 shrink-0"
              :class="{ invisible: !checked.has(item.value) }"
            />
          </button>
        </VirtualList>
        <p
          v-if="shown.length === 0 && !$slots.after"
          class="text-muted p-2 text-sm"
        >
          {{ $t('components.itemPicker.empty') }}
        </p>
      </div>
      <slot name="after" :search="search.trim()" :choose="choose" />
    </template>

    <template v-if="many" #footer>
      <div class="flex w-full gap-2">
        <UButton
          color="neutral"
          variant="subtle"
          block
          icon="material-symbols:close-rounded"
          :disabled="draft.length === 0"
          @click="draft = []"
        >
          {{ $t('components.itemPicker.clear') }}
        </UButton>
        <UButton block @click="open = false">
          {{ $t('components.itemPicker.done') }}
        </UButton>
      </div>
    </template>
  </PopoverModal>
</template>
