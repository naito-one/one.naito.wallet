<script setup lang="ts">
import { naitoOne, type NaitoOnePage } from '~/lib/naitoOne'

defineProps<{
  /**
   * Page of the Naito One website, opened in a new tab
   */
  page: NaitoOnePage
  /**
   * Tooltip saying what the page answers
   */
  tooltip?: string
}>()
</script>

<template>
  <UTooltip arrow :text="tooltip" :disabled="!tooltip">
    <ULink
      :to="naitoOne[page]"
      target="_blank"
      class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
      ><UIcon name="material-symbols:open-in-new-rounded" /><slot
    /></ULink>
  </UTooltip>
</template>
