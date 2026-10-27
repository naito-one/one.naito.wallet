<script setup lang="ts">
import * as schema from '~/db/schema'
import type { CategoryNode } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  disabled?: boolean
}>()

const selected = defineModel<string | null>({ required: true })

const open = ref(false)
useModalHistory(open)

const byId = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

const current = computed(() =>
  selected.value ? byId.value.get(selected.value) : undefined,
)

const defaultColor = '#eee'

function choose(category: CategoryNode) {
  selected.value = category.id
  open.value = false
}
</script>

<template>
  <UButton
    color="neutral"
    variant="subtle"
    block
    :disabled="disabled"
    :icon="current?.icon"
    @click="open = true"
    :ui="{
      base: useBlackText(current?.color ?? defaultColor)
        ? 'text-black'
        : 'text-white',
    }"
    :style="{ 'background-color': current?.color ?? defaultColor }"
  >
    {{ current?.name ?? $t('components.categoryPicker.choose') }}
  </UButton>

  <UModal v-model:open="open" :title="$t('components.categoryPicker.choose')">
    <template #body>
      <CategoryTree selectable :categories="categories" @select="choose" />
    </template>
  </UModal>
</template>
