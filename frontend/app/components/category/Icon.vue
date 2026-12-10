<script setup lang="ts">
import { useBlackText } from '~/utils'

// the caller sets the circle's size, such as `size-10`
defineProps<{ icon: string; color: string }>()
</script>

<template>
  <span
    class="flex shrink-0 items-center justify-center rounded-full"
    :class="useBlackText(color) ? 'text-black' : 'text-white'"
    :style="{ backgroundColor: color }"
  >
    <UIcon :name="icon" class="size-4" />
  </span>
</template>
