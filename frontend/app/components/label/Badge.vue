<script setup lang="ts">
import { type Label } from '~/db/schema'
import { useBlackText } from '~/utils'
defineProps<{ label: Pick<Label, 'name' | 'color'> }>()
</script>
<template>
  <UBadge
    :label="label.name"
    color="neutral"
    :style="{ backgroundColor: label.color }"
    size="lg"
    class="max-w-[min(100%,18rem)] min-w-0 px-3"
    :ui="{
      base: useBlackText(label.color) ? 'text-black' : 'text-white',
    }"
  />
</template>
