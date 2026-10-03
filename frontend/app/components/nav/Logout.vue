<script setup lang="ts">
const { onLogout } = useLogout()
</script>
<template>
  <UTooltip arrow :text="$t('components.navLogout.tooltip')">
    <UButton @click="onLogout" square color="neutral" variant="soft">
      <UIcon name="material-symbols:logout-rounded" />
    </UButton>
  </UTooltip>
</template>
