<script setup lang="ts">
import type { TooltipProps } from '@nuxt/ui'

// attributes go on the link only, not on the tooltip
defineOptions({ inheritAttrs: false })

defineProps<{
  /**
   * Accessible name of the link, also shown as its tooltip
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
    <ULink v-bind="$attrs" :aria-label="label">
      <slot />
    </ULink>
  </UTooltip>
</template>
