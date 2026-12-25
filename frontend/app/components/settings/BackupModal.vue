<script setup lang="ts">
const open = defineModel<boolean>('open', { required: true })

const props = defineProps<{
  /**
   * The phone's platform. Decides who stores the backup
   */
  platform: 'android' | 'ios'
}>()

/**
 * Help page of the company storing the backup, about how it encrypts it
 */
const HELP = {
  android: 'https://support.google.com/android/answer/2819582',
  ios: 'https://support.apple.com/en-us/102651',
}

const emit = defineEmits<{
  confirm: []
}>()

useModalHistory(open)
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t(`components.settingsBackupModal.${platform}.title`)"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t(`components.settingsBackupModal.${platform}.what`) }}</p>
        <p>{{ $t('components.settingsBackupModal.contents') }}</p>
        <i18n-t
          scope="global"
          :keypath="`components.settingsBackupModal.${platform}.encryption`"
          tag="p"
        >
          <template v-slot:help>
            <ULink
              :to="HELP[props.platform]"
              target="_blank"
              class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
              ><UIcon name="material-symbols:open-in-new-rounded" />{{
                $t(`components.settingsBackupModal.${platform}.help`)
              }}</ULink
            >
          </template>
        </i18n-t>
        <UAlert
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="$t(`components.settingsBackupModal.${platform}.trust`)"
        />
        <p v-if="platform === 'android'" class="text-muted text-sm">
          {{ $t('components.settingsBackupModal.android.otherServices') }}
        </p>
        <div class="xs:flex-row mt-3 flex flex-col gap-2">
          <UButton color="neutral" block variant="subtle" @click="open = false">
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
