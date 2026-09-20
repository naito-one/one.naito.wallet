<script setup lang="ts">
const { onLogout } = useLogout()
</script>
<template>
  <UButton
    @click="onLogout"
    square
    color="neutral"
    variant="soft"
    :aria-label="$t('general.logout')"
  >
    <UIcon name="material-symbols:logout-rounded" />
  </UButton>
</template>
