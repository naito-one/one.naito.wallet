<script setup lang="ts">
import { categoryTree, type CategoryNode } from '~/lib/categories'
import * as schema from '~/db/schema'

const props = defineProps<{
  categories: schema.Category[]
  /**
   * Whether a category answers a click. The picker selects the one clicked, and the categories page opens it for editing
   */
  selectable?: boolean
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
        @select="$emit('select', $event)"
      />
    </li>
  </ul>
</template>
