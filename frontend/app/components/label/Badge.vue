<script setup lang="ts">
import { type Label } from '~/db/schema'
import { useBlackText } from '~/utils'
defineProps<{ label: Label }>()
</script>
<template>
  <UBadge
    :label="label.name"
    color="neutral"
    :style="{ backgroundColor: label.color }"
    size="lg"
    class="w-0 max-w-max grow px-3"
    :ui="{
      base: useBlackText(label.color) ? 'text-black' : 'text-white',
    }"
  />
</template>
