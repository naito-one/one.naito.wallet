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
    icon="material-symbols:logout-rounded"
  />
</template>
