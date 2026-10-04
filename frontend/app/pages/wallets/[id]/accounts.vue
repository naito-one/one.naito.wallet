<script setup lang="ts">
definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const localePath = useLocalePath()

const walletId =
  typeof route.params.id === 'string' ? route.params.id : undefined

// nullish wallet id: navigate straight away
// TODO: navigate if the wallet doesn't exist as well
if (!walletId) {
  await navigateTo(localePath('/'))
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    I am accounts of wallet {{ walletId }}
  </div>
</template>
