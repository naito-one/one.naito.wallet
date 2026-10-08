<script setup lang="ts">
// TODO: placeholder interface. the tree, the modals and the logic behind them work; the layout, the icon picker and the create-child and delete affordances on each row are still to be designed
import type * as schema from '~/db/schema'
import type { CategoryNode } from '~/lib/categories'

definePageMeta({
  layout: 'wallet',
  sync: ['categories'],
})

const route = useRoute()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { categories, query } = useWalletCategories(walletId)

const loading = useFirstSync(['categories'], query)

const editing = ref<schema.Category | null>(null)
const editingOpen = useTargetModal(editing)

const deleting = ref<schema.Category | null>(null)
const deletingOpen = useTargetModal(deleting)

const creating = ref(false)
const parentId = ref<string | null>(null)

function createRoot() {
  parentId.value = null
  creating.value = true
}

function edit(category: CategoryNode) {
  editing.value = category
}

// TODO: deleting is reached from the edit modal until each row carries its own buttons
function remove(category: schema.Category) {
  editing.value = null
  deleting.value = category
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && categories.length === 0" class="h-24 w-full" />

    <CategoryTree selectable :categories="categories" @select="edit" />

    <UButton block @click="createRoot">
      {{ $t('general.createCategory') }}
    </UButton>

    <CategoryFormModal
      v-model:open="editingOpen"
      :wallet-id="walletId"
      :categories="categories"
      :category="editing"
      @delete="remove"
    />

    <CategoryFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :categories="categories"
      :category="null"
      :parent-id="parentId"
    />

    <CategoryDeleteModal
      v-model:open="deletingOpen"
      :categories="categories"
      :category="deleting"
    />
  </div>
</template>
