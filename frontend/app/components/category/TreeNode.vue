<script setup lang="ts">
// a category's row and the rows of its descendants, rendered recursively
import { MAX_CATEGORY_DEPTH, type CategoryNode } from '~/lib/categories'

const props = defineProps<{
  node: CategoryNode
  /**
   * Depth of the category, starting at 1. Sets the indent
   */
  depth: number
  /**
   * Number of records filed directly under each category, by id
   */
  counts: Map<string, number>
  /**
   * Categories that hold a category with a `key`, themselves included
   */
  locked: Set<string>
}>()

const emit = defineEmits<{
  edit: [category: CategoryNode]
  create: [parent: CategoryNode]
  delete: [category: CategoryNode]
}>()

const { t } = useI18n()

const count = computed(() => props.counts.get(props.node.id) ?? 0)

const lockReason = computed(() =>
  props.node.key
    ? t('components.categoryTreeNode.needed')
    : t('components.categoryTreeNode.holdsNeeded'),
)

const touch = useTouch()

// on touch, a tooltip never opens by itself. we open it when the user taps the lock, to show why the category can't be deleted
const lockOpen = ref(false)
</script>

<template>
  <div class="flex h-14">
    <UTooltip arrow :text="$t('general.editCategory')">
      <button
        class="flex h-14 w-0 grow cursor-pointer items-center gap-3 pe-2"
        :style="{ paddingInlineStart: `${(depth - 1) * 1.25 + 1}rem` }"
        @click="emit('edit', node)"
      >
        <CategoryIcon :icon="node.icon" :color="node.color" class="size-8" />
        <span class="truncate text-start">{{ node.name }}</span>
        <UBadge
          v-if="count > 0"
          color="neutral"
          variant="subtle"
          :label="count"
          class="shrink-0"
        />
      </button>
    </UTooltip>

    <IconButton
      v-if="depth < MAX_CATEGORY_DEPTH"
      :label="$t('components.categoryTreeNode.create')"
      class="w-11 justify-center"
      color="neutral"
      variant="ghost"
      icon="material-symbols:add-rounded"
      @click="emit('create', node)"
    />
    <span v-else class="w-11 shrink-0"></span>

    <IconButton
      v-if="locked.has(node.id)"
      :label="lockReason"
      v-model:tooltip-open="lockOpen"
      :tooltip="{ disableClosingTrigger: touch }"
      class="w-11 justify-center"
      color="neutral"
      variant="ghost"
      icon="material-symbols:lock-outline"
      @click="lockOpen = touch || lockOpen"
    />
    <IconButton
      v-else
      :label="$t('general.delete')"
      class="w-11 justify-center"
      color="neutral"
      variant="ghost"
      icon="material-symbols:delete-outline-rounded"
      @click="emit('delete', node)"
    />
  </div>

  <CategoryTreeNode
    v-for="child of node.children"
    :key="child.id"
    :node="child"
    :depth="depth + 1"
    :counts="counts"
    :locked="locked"
    @edit="emit('edit', $event)"
    @create="emit('create', $event)"
    @delete="emit('delete', $event)"
  />
</template>
