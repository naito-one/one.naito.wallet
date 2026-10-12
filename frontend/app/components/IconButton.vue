<script setup lang="ts">
import type { TooltipProps } from '@nuxt/ui'

// attributes go on the button only, not on the tooltip
defineOptions({ inheritAttrs: false })

defineProps<{
  /**
   * Accessible name of the button, also shown as its tooltip
   */
  label: string
  /**
   * Keyboard shortcut shown beside the label
   */
  kbds?: TooltipProps['kbds']
  /**
   * Other tooltip props, such as its side
   */
  tooltip?: TooltipProps
}>()
</script>

<template>
  <UTooltip arrow :text="label" :kbds="kbds" v-bind="tooltip">
    <UButton v-bind="$attrs" :aria-label="label">
      <slot />
    </UButton>
  </UTooltip>
</template>
