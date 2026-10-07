<script setup lang="ts">
import type { TooltipProps } from '@nuxt/ui'

// without this the attributes land on the tooltip's root as well as on the link
defineOptions({ inheritAttrs: false })

defineProps<{
  /**
   * The link's accessible name, shown as its tooltip
   */
  label: string
  /**
   * Keyboard shortcut shown beside the label
   */
  kbds?: TooltipProps['kbds']
  /**
   * Everything else the tooltip takes, such as which side it opens on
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
