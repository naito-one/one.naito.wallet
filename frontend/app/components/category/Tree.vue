<script setup lang="ts">
import { categoryTree, type CategoryNode } from '~/lib/categories'
import * as schema from '~/db/schema'

const props = defineProps<{
  categories: schema.Category[]
  /**
   * Whether categories can be clicked
   */
  selectable?: boolean
  /**
   * Tooltip of every category, when they can be clicked
   */
  tooltip?: string
  /**
   * Categories shown as selected, with a check
   */
  selectedIds?: Set<string>
}>()

defineEmits<{
  select: [category: CategoryNode]
}>()

const tree = computed(() => categoryTree(props.categories))
</script>

<template>
  <ul class="flex w-full flex-col gap-2">
    <li
      v-for="node of tree"
      :key="node.id"
      class="flex flex-col overflow-hidden rounded-md"
    >
      <CategoryTreeNode
        :node="node"
        :depth="1"
        :selectable="selectable"
        :tooltip="tooltip"
        :selected-ids="selectedIds"
        @select="$emit('select', $event)"
      />
    </li>
  </ul>
</template>
