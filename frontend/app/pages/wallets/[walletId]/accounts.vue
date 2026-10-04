<script setup lang="ts">
definePageMeta({
  layout: 'wallet',
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    I am accounts of wallet {{ walletId }}
  </div>
</template>
