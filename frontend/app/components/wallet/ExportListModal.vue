<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{
  title: string
  wallets: { id: string; name: string }[]
  /**
   * Ids of the wallets the user saved. `save` adds to it
   */
  saved: Set<string>
  /**
   * Save the export file of a wallet. Shows its own error instead of throwing
   */
  save: (walletId: string) => Promise<void>
}>()

const saving = reactive(new Set<string>())

useModalHistory(open, () => saving.size === 0)

watch(
  () => props.wallets.every((wallet) => props.saved.has(wallet.id)),
  (all) => {
    if (all) {
      open.value = false
    }
  },
)

async function onSave(walletId: string) {
  saving.add(walletId)
  try {
    await props.save(walletId)
  } finally {
    saving.delete(walletId)
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="title"
    :dismissible="saving.size === 0"
    :close="saving.size === 0"
  >
    <template #body>
      <p class="mb-4">
        {{ $t('components.walletExportListModal.description') }}
      </p>
      <ul class="flex flex-col gap-2">
        <li
          v-for="wallet in wallets"
          :key="wallet.id"
          class="flex items-center gap-3"
        >
          <span class="min-w-0 flex-1 truncate">{{ wallet.name }}</span>
          <UButton
            color="neutral"
            variant="subtle"
            :icon="
              saved.has(wallet.id)
                ? 'material-symbols:check-rounded'
                : 'material-symbols:download-rounded'
            "
            :loading="saving.has(wallet.id)"
            :disabled="saved.has(wallet.id)"
            @click="onSave(wallet.id)"
          >
            {{ $t('components.walletExportListModal.export') }}
          </UButton>
        </li>
      </ul>
    </template>
  </UModal>
</template>
