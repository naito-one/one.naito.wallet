<script setup lang="ts">
const { onLogout } = useLogout()
</script>
<template>
  <IconButton
    :label="$t('components.navLogout.tooltip')"
    square
    color="neutral"
    variant="soft"
    @click="onLogout"
  >
    <UIcon name="material-symbols:logout-rounded" />
  </IconButton>
</template>
