<script setup lang="ts">
useRemoteLogout()
useLeavingBlocked()
useChangesRefused()
useClockAhead()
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
