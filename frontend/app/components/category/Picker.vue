<script setup lang="ts" generic="Multiple extends boolean = false">
import * as schema from '~/db/schema'
import { matchesSearch } from '~/utils'
import {
  categoriesMatching,
  categoryTree,
  type CategoryNode,
} from '~/lib/categories'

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
   * Label of a choice above the tree that picks no category. Without it, a picked category can only be swapped for another
   */
  noneLabel?: string
  /**
   * Choices listed above the categories, such as creating a new one
   */
  choices?: { value: string; label: string }[]
}>()

const selected = defineModel<Multiple extends true ? string[] : string | null>({
  required: true,
})
const open = defineModel<boolean>('open', { default: false })

defineSlots<{
  /**
   * The button that opens the picker. Defaults to the picker's own, which shows the picked category with its icon
   */
  default?: () => unknown
}>()

/**
 * The choices, then the categories in the order of the tree, each category with its depth from 1
 */
const items = computed(() => {
  const rows: (
    | { value: string; label: string; category?: undefined }
    | { value: string; label: string; category: CategoryNode; depth: number }
  )[] = [...(props.choices ?? [])]
  const visit = (node: CategoryNode, depth: number) => {
    rows.push({ value: node.id, label: node.name, category: node, depth })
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
  return rows.filter((row) =>
    row.category
      ? kept.has(row.category.id)
      : matchesSearch(search, [row.label]),
  )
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
    <template v-if="$slots.default" #default>
      <slot />
    </template>

    <template #label="{ label }">
      <span v-if="current" class="flex items-center gap-2">
        <CategoryIcon
          :icon="current.icon"
          :color="current.color"
          class="-my-0.5 size-6"
        />
        {{ current.name }}
      </span>
      <template v-else-if="ids.length > 1">{{
        $t('components.categoryPicker.count', ids.length)
      }}</template>
      <template v-else>{{ label }}</template>
    </template>

    <template #item="{ item }">
      <span
        v-if="item.category"
        class="flex items-center gap-2"
        :style="{ paddingInlineStart: `${(item.depth - 1) * 1.25}rem` }"
      >
        <CategoryIcon
          :icon="item.category.icon"
          :color="item.category.color"
          class="size-7"
        />
        {{ item.label }}
      </span>
      <template v-else>{{ item.label }}</template>
    </template>
  </ItemPicker>
</template>
