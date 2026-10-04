<script setup lang="ts">
import { categoryTree } from '~/lib/categories'
import * as schema from '~/db/schema'
import { useBlackText } from '~/utils'

const props = defineProps<{
  categories: schema.Category[]
}>()

const tree = computed(() => categoryTree(props.categories))
</script>

<template>
  <ul class="flex w-full flex-col gap-2">
    <li
      v-for="category of tree"
      :key="category.id"
      class="flex flex-col overflow-hidden rounded-md"
      :style="{ backgroundColor: category.color }"
      :class="useBlackText(category.color) ? 'text-black' : 'text-white'"
    >
      <div class="flex items-center gap-2 p-3">
        <UIcon :name="category.icon" class="text-xl" />
        {{ category.name }}
      </div>
      <div
        v-for="child of category.children"
        :key="child.id"
        class="ml-6 flex items-center gap-2 p-3"
        :style="{ backgroundColor: child.color }"
        :class="useBlackText(child.color) ? 'text-black' : 'text-white'"
      >
        <UIcon :name="child.icon" class="text-xl" />
        {{ child.name }}
      </div>
    </li>
  </ul>
</template>
