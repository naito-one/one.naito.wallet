<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const busy = ref(false)

useModalHistory(open, () => !busy.value)
</script>
<template>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="$t('components.subscriptionOfflineModal.title')"
  >
    <template #body>
      <!-- mounted only while open, so its wallet queries don't run behind every page holding the modal -->
      <SubscriptionOfflineForm v-model:busy="busy" @close="open = false" />
    </template>
  </UModal>
</template>
