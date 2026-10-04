<script setup lang="ts">
import * as schema from '~/db/schema'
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

// a category whose parent we don't hold is shown as a root, the way a record whose category we don't hold is shown without one (docs/architecture.md)
// TODO: handle arbitrary category depth. we cannot know the depth of the tree, so this shows two levels, as wallet-spa did
const tree = computed(() => {
  const roots = props.categories.filter(
    (category) => !category.categoryId || !byId.value.has(category.categoryId),
  )
  return roots.map((root) => ({
    ...root,
    children: props.categories.filter(
      (category) => category.categoryId === root.id,
    ),
  }))
})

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
