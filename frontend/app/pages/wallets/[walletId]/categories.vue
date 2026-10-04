<script setup lang="ts">
// TODO: the categories can only be read here. Creating, editing and reparenting one is its own card, and the categories carrying a `key` are the ones it must refuse to delete
definePageMeta({
  layout: 'wallet',
  sync: ['categories'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { categories, query } = useWalletCategories(walletId)

const loading = useFirstSync(['categories'], query)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && categories.length === 0" class="h-24 w-full" />

    <CategoryTree :categories="categories" />
  </div>
</template>
