<script setup lang="ts">
const { onLogout } = useLogout()
</script>
<template>
  <UTooltip :text="$t('components.navLogout.tooltip')">
    <UButton
      @click="onLogout"
      square
      color="neutral"
      variant="soft"
      :aria-label="$t('general.logout')"
    >
      <UIcon name="material-symbols:logout-rounded" />
    </UButton>
  </UTooltip>
</template>
