<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  confirm: []
}>()

useModalHistory(open)
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.settingsBackupModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.settingsBackupModal.what') }}</p>
        <p>{{ $t('components.settingsBackupModal.contents') }}</p>
        <i18n-t keypath="components.settingsBackupModal.encryption" tag="p">
          <template v-slot:help>
            <ULink
              to="https://support.google.com/android/answer/2819582"
              target="_blank"
              class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
              ><UIcon name="material-symbols:open-in-new-rounded" />{{
                $t('components.settingsBackupModal.help')
              }}</ULink
            >
          </template>
        </i18n-t>
        <UAlert
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="$t('components.settingsBackupModal.trust')"
        />
        <p class="text-muted text-sm">
          {{ $t('components.settingsBackupModal.otherServices') }}
        </p>
        <div class="xs:flex-row mt-3 flex flex-col gap-2">
          <UButton color="neutral" block variant="soft" @click="open = false">
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            block
            @click="
              () => {
                emit('confirm')
                open = false
              }
            "
          >
            {{ $t('components.settingsBackupModal.confirm') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
