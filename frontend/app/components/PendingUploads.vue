<script setup lang="ts">
const { $sync } = useNuxtApp()
</script>

<template>
  <p class="text-muted text-center text-sm">
    {{ $t('components.pendingUploads.count', $sync.status.pending) }}
  </p>
</template>
