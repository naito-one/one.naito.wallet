<script setup lang="ts">
// TODO: the statistics have no interface yet
definePageMeta({
  layout: 'wallet',
})
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <p class="text-muted">
      {{ $t('pages.wallets-walletId-statistics.empty') }}
    </p>
  </div>
</template>
