<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

const emit = defineEmits<{
  /**
   * The user wants an empty wallet instead
   */
  declined: []
}>()

const { t } = useI18n()
const toast = useToast()

function decline() {
  open.value = false
  toast.add({
    title: t('components.walletDemoModal.declined'),
    icon: 'material-symbols:info-outline-rounded',
  })
  emit('declined')
}
</script>

<template>
  <UModal v-model:open="open" :title="$t('components.walletDemoModal.title')">
    <template #body>
      <div class="flex flex-col gap-6">
        <p>{{ $t('components.walletDemoModal.body') }}</p>
        <WalletDemoButtons />
        <UButton block variant="soft" @click="decline">{{
          $t('components.walletDemoModal.decline')
        }}</UButton>
      </div>
    </template>
  </UModal>
</template>
