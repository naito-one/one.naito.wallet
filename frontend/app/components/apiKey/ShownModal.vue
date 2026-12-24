<script setup lang="ts">
/**
 * The key just created. Null while the modal is closed
 */
const apiKey = defineModel<string | null>({ required: true })

const open = useTargetModal(apiKey)
useModalHistory(open)
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.apiKeyShownModal.title')">
    <template #body>
      <div class="flex flex-col gap-4">
        <p>{{ $t('components.apiKeyShownModal.once') }}</p>
        <div class="flex items-center gap-1">
          <UInput
            variant="subtle"
            readonly
            :model-value="apiKey ?? ''"
            class="grow font-mono"
          />
          <CopyButton :value="apiKey ?? ''" />
        </div>
        <UButton block @click="open = false">
          {{ $t('general.close') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
