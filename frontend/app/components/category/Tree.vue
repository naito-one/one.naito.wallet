<script setup lang="ts">
// the categories page's list. each top-level category and everything under it share one card
import type { CategoryNode } from '~/lib/categories'

defineProps<{
  /**
   * Top-level categories, as `categoryTree` builds them
   */
  roots: CategoryNode[]
  /**
   * Number of records filed directly under each category, by id
   */
  counts: Map<string, number>
  /**
   * Categories that hold a category with a `key`, themselves included
   */
  locked: Set<string>
}>()

defineEmits<{
  edit: [category: CategoryNode]
  create: [parent: CategoryNode]
  delete: [category: CategoryNode]
}>()
</script>

<template>
  <ul class="flex w-full flex-col gap-2">
    <li
      v-for="root of roots"
      :key="root.id"
      class="bg-elevated divide-default flex flex-col divide-y rounded-md"
    >
      <CategoryTreeNode
        :node="root"
        :depth="1"
        :counts="counts"
        :locked="locked"
        @edit="$emit('edit', $event)"
        @create="$emit('create', $event)"
        @delete="$emit('delete', $event)"
      />
    </li>
  </ul>
</template>
