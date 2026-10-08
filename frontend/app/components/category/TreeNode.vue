<script setup lang="ts">
// one category and everything under it. recursive, so it renders a hierarchy of any depth the wallet allows
import type { CategoryNode } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  node: CategoryNode
  /**
   * How deep this category sits, the first level being 1, which is what the indent is taken from
   */
  depth: number
  /**
   * Whether a category answers a click
   */
  selectable?: boolean
}>()

const emit = defineEmits<{
  select: [category: CategoryNode]
}>()

const black = computed(() => useBlackText(props.node.color))
</script>

<template>
  <component
    :is="selectable ? 'button' : 'div'"
    :type="selectable ? 'button' : undefined"
    class="flex w-full items-center gap-3 p-3 text-left"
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

  <CategoryTreeNode
    v-for="child of node.children"
    :key="child.id"
    :node="child"
    :depth="depth + 1"
    :selectable="selectable"
    @select="emit('select', $event)"
  />
</template>
