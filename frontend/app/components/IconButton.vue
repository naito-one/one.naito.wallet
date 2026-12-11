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

/**
 * Whether the tooltip is open. Lets the caller open it on a tap, where tooltips don't open by themselves
 */
// undefined when the caller passes nothing, so the tooltip opens and closes by itself
const tooltipOpen = defineModel<boolean | undefined>('tooltipOpen', {
  default: undefined,
})
</script>

<template>
  <UTooltip
    v-model:open="tooltipOpen"
    arrow
    :text="label"
    :kbds="kbds"
    v-bind="tooltip"
  >
    <UButton v-bind="$attrs" :aria-label="label">
      <slot />
    </UButton>
  </UTooltip>
</template>
