<script setup lang="ts">
defineProps<{
  description: string
  disabled?: boolean
}>()

const emit = defineEmits<{
  /**
   * The user wants to switch to the offline version. The parent closes its own modal and opens `SubscriptionOfflineModal` outside of it
   */
  switch: []
}>()
</script>
<template>
  <UAlert
    color="info"
    variant="soft"
    icon="material-symbols:cloud-off-outline-rounded"
    :description="description"
    :actions="[
      {
        label: $t('general.switchOffline'),
        color: 'info',
        variant: 'outline',
        disabled,
        size: 'md',
        onClick: () => emit('switch'),
      },
    ]"
  />
</template>
