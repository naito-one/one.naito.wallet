<script setup lang="ts">
// a category and its descendants, rendered recursively
import type { CategoryNode } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  node: CategoryNode
  /**
   * Depth of the category, starting at 1. Sets the indent
   */
  depth: number
  /**
   * Whether categories can be clicked
   */
  selectable?: boolean
  /**
   * Tooltip of every category, when they can be clicked
   */
  tooltip?: string
}>()

const emit = defineEmits<{
  select: [category: CategoryNode]
}>()

const black = computed(() => useBlackText(props.node.color))
</script>

<template>
  <UTooltip arrow :text="tooltip" :disabled="!tooltip">
    <component
      :is="selectable ? 'button' : 'div'"
      :type="selectable ? 'button' : undefined"
      class="flex w-full items-center gap-3 p-3 text-start"
      :class="[
        black ? 'text-black' : 'text-white',
        selectable && 'cursor-pointer',
      ]"
      :style="{
        backgroundColor: node.color,
        paddingInlineStart: `${(depth - 1) * 1.5 + 0.75}rem`,
      }"
      @click="selectable && emit('select', node)"
    >
      <UIcon :name="node.icon" />
      {{ node.name }}
    </component>
  </UTooltip>

  <CategoryTreeNode
    v-for="child of node.children"
    :key="child.id"
    :node="child"
    :depth="depth + 1"
    :selectable="selectable"
    :tooltip="tooltip"
    @select="emit('select', $event)"
  />
</template>
