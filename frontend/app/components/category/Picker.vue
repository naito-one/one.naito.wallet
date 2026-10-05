<script setup lang="ts">
import * as schema from '~/db/schema'
import { categoryTree } from '~/lib/categories'
import { useBlackText } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
  disabled?: boolean
}>()

const selected = defineModel<string | null>({ required: true })

const open = ref(false)

const byId = computed(
  () => new Map(props.categories.map((category) => [category.id, category])),
)

const current = computed(() =>
  selected.value ? byId.value.get(selected.value) : undefined,
)

const defaultColor = '#eee'

const tree = computed(() => categoryTree(props.categories))

function choose(categoryId: string) {
  selected.value = categoryId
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
    {{ current?.name ?? $t('components.categoryPicker.none') }}
  </UButton>

  <UModal v-model:open="open" :title="$t('components.categoryPicker.title')">
    <template #body>
      <ul class="flex flex-col gap-2">
        <li
          v-for="category of tree"
          :key="category.id"
          class="flex flex-col overflow-hidden rounded-md"
          :style="{ backgroundColor: category.color }"
          :class="useBlackText(category.color) ? 'text-black' : 'text-white'"
        >
          <button
            type="button"
            class="flex cursor-pointer items-center gap-2 p-3 text-left"
            @click="choose(category.id)"
          >
            <UIcon :name="category.icon" class="text-xl" />
            {{ category.name }}
          </button>
          <button
            v-for="child of category.children"
            :key="child.id"
            type="button"
            class="ml-6 flex cursor-pointer items-center gap-2 p-3 text-left"
            :style="{ backgroundColor: child.color }"
            :class="useBlackText(child.color) ? 'text-black' : 'text-white'"
            @click="choose(child.id)"
          >
            <UIcon :name="child.icon" class="text-xl" />
            {{ child.name }}
          </button>
        </li>
      </ul>
    </template>
  </UModal>
</template>
