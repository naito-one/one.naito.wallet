<script setup lang="ts" generic="Multiple extends boolean = false">
import * as schema from '~/db/schema'
import {
  categoriesMatching,
  categoryTree,
  type CategoryNode,
} from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  disabled?: boolean
  /**
   * Whether several categories can be picked. The picker then stays open until the user is done
   */
  multiple?: Multiple
  /**
   * Title of the picker, such as the label of its field. Defaults to "Category"
   */
  title?: string
  /**
   * Label of the button while no category is picked
   */
  placeholder?: string
  /**
   * Label of a choice above the tree that picks no category. Without it, a picked category can only be swapped for another
   */
  noneLabel?: string
}>()

const selected = defineModel<Multiple extends true ? string[] : string | null>({
  required: true,
})
const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  /**
   * The button that opens the picker. Defaults to one in the colour of the picked category
   */
  default?: () => unknown
}>()

const { t } = useI18n()

/**
 * The categories in the order of the tree, each with its depth from 1
 */
const items = computed(() => {
  const rows: (CategoryNode & {
    value: string
    label: string
    depth: number
  })[] = []
  const visit = (node: CategoryNode, depth: number) => {
    rows.push({ ...node, value: node.id, label: node.name, depth })
    node.children.forEach((child) => visit(child, depth + 1))
  }
  categoryTree(props.categories).forEach((root) => visit(root, 1))
  return rows
})

// a match keeps its ancestors, so it still shows where it sits in the tree
function filter(rows: typeof items.value, search: string) {
  const kept = new Set(
    categoriesMatching(props.categories, search).map((category) => category.id),
  )
  return rows.filter((row) => kept.has(row.id))
}

const ids = computed<string[]>(() => {
  const value = selected.value as string[] | string | null
  if (Array.isArray(value)) {
    return value
  }
  return value ? [value] : []
})

const current = computed(() =>
  ids.value.length === 1
    ? props.categories.find((category) => category.id === ids.value[0])
    : undefined,
)

const label = computed(() => {
  if (ids.value.length > 1) {
    return t('components.categoryPicker.count', ids.value.length)
  }
  return (
    current.value?.name ??
    props.noneLabel ??
    props.placeholder ??
    t('components.categoryPicker.choose')
  )
})

const defaultColor = '#eee'
</script>

<template>
  <!-- the picker can't take our generic as its own, so we pass it the single-pick types. They are the same at runtime -->
  <ItemPicker
    :model-value="selected as string | null"
    @update:model-value="selected = $event as typeof selected"
    v-model:open="open"
    :items="items"
    :filter="filter"
    :multiple="multiple as false"
    :disabled="disabled"
    :none-label="noneLabel"
    :title="title ?? $t('general.category')"
  >
    <slot>
      <UButton
        color="neutral"
        variant="subtle"
        block
        :disabled="disabled"
        :icon="current?.icon"
        :ui="{
          base: useBlackText(current?.color ?? defaultColor)
            ? 'text-black'
            : 'text-white',
        }"
        :style="{ 'background-color': current?.color ?? defaultColor }"
      >
        {{ label }}
      </UButton>
    </slot>

    <template #item="{ item }">
      <span
        class="flex items-center gap-2"
        :style="{ paddingInlineStart: `${(item.depth - 1) * 1.25}rem` }"
      >
        <span
          class="flex size-7 shrink-0 items-center justify-center rounded-full"
          :class="useBlackText(item.color) ? 'text-black' : 'text-white'"
          :style="{ backgroundColor: item.color }"
        >
          <UIcon :name="item.icon" class="size-4" />
        </span>
        {{ item.name }}
      </span>
    </template>
  </ItemPicker>
</template>
