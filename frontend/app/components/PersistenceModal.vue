<script setup lang="ts">
import { explainingPersistence } from '~/lib/persistence'

useModalHistory(explainingPersistence)

function onContinue() {
  explainingPersistence.value = false
  // a browser that asks the user shows its question now, after they read ours. Either answer is fine, so we don't wait for it
  void navigator.storage.persist()
}
</script>
<template>
  <UModal
    v-model:open="explainingPersistence"
    :title="$t('components.persistenceModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.persistenceModal.description') }}</p>
        <UButton block class="mt-3" @click="onContinue">
          {{ $t('components.persistenceModal.continue') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
