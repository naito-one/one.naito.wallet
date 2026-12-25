<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  confirm: []
}>()

useModalHistory(open)

function confirm() {
  emit('confirm')
  open.value = false
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.shareApiAccessModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.shareApiAccessModal.what') }}</p>
        <p>{{ $t('components.shareApiAccessModal.secret') }}</p>
        <p>{{ $t('components.shareApiAccessModal.revoke') }}</p>
        <UAlert
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="$t('components.shareApiAccessModal.trust')"
        />
        <div class="xs:flex-row mt-3 flex flex-col gap-2">
          <UButton color="neutral" block variant="subtle" @click="open = false">
            {{ $t('components.shareApiAccessModal.leaveOff') }}
          </UButton>
          <UButton block @click="confirm">
            {{ $t('components.shareApiAccessModal.confirm') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
