<script setup lang="ts">
// attributes go to the button
defineOptions({ inheritAttrs: false })

const { disabled } = defineProps<{
  disabled?: boolean
}>()

const { $sync } = useNuxtApp()
</script>

<template>
  <!-- the span takes the taps a disabled button ignores, so they open the tooltip -->
  <TapTooltip
    arrow
    :disabled="$sync.status.online"
    :text="$t('general.unavailableOffline')"
  >
    <span class="flex w-full">
      <UButton
        v-bind="$attrs"
        block
        :disabled="disabled || !$sync.status.online"
        class="disabled:pointer-events-none"
        >{{ $t('pages.subscription.offer.addTime') }}</UButton
      >
    </span>
  </TapTooltip>
</template>
