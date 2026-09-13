<script setup lang="ts">
import { providePGlite } from '@electric-sql/pglite-vue'

if (import.meta.client) {
  const { pg } = await import('./db/database')
  providePGlite(pg)
}
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <NuxtLoadingIndicator />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
