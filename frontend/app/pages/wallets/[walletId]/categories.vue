<script setup lang="ts">
// TODO: placeholder interface. the tree, the modals and their logic work. the layout, the icon picker and the per-row create and delete buttons are still to be designed
import type * as schema from '~/db/schema'
import { categoriesMatching, type CategoryNode } from '~/lib/categories'

definePageMeta({
  layout: 'wallet',
  rememberQuery: true,
})

const route = useRoute()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

const { categories, query } = useWalletCategories(walletId)

const loading = useFirstSync(['categories'], query)

const text = useQueryParam('q', '')

const shown = computed(() => categoriesMatching(categories.value, text.value))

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
    class="flex w-full grow flex-col items-center gap-4 p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <USkeleton v-if="loading && categories.length === 0" class="h-24 w-full" />

    <p
      v-if="categories.length > 0 && shown.length === 0"
      class="text-muted text-center italic"
    >
      {{ $t('pages.wallets-walletId-categories.noMatch') }}
    </p>

    <CategoryTree
      selectable
      :tooltip="$t('general.editCategory')"
      :categories="shown"
      @select="edit"
    />

    <UTooltip
      arrow
      :text="$t('pages.wallets-walletId-categories.createTooltip')"
    >
      <UButton block @click="createRoot">
        {{ $t('general.createCategory') }}
      </UButton>
    </UTooltip>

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

  <FilterBar v-model:text="text" />
</template>
