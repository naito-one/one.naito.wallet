<script setup lang="ts">
import { forgetRestore, restoreWallets, walletsToRestore } from '~/lib/rescue'
import { loggedOut } from '~/lib/session'

const { t } = useI18n()
const toast = useToast()
const failed = useErrorToast()

/**
 * Wallets that only the backup holds, after the local database was reset. Null without a reset
 */
const toRestore = walletsToRestore()
const open = ref(false)
const restoring = ref(false)

onMounted(() => {
  if (toRestore === null) {
    return
  }
  if (toRestore.length > 0) {
    open.value = true
    return
  }
  forgetRestore()
  toast.add({
    title: t('components.databaseRestoreModal.title'),
    description: loggedOut.value
      ? undefined
      : t('components.databaseRestoreModal.downloading'),
    color: 'success',
    icon: 'material-symbols:check-circle-outline-rounded',
  })
})

async function onFiles(files: File[] | null | undefined) {
  if (!files?.length || !toRestore) {
    return
  }
  restoring.value = true
  try {
    const restored = await restoreWallets(files, toRestore)
    forgetRestore()
    open.value = false
    toast.add({
      title: t('components.databaseRestoreModal.restored', restored),
      color: 'success',
      icon: 'material-symbols:check-circle-outline-rounded',
    })
  } catch (e) {
    failed(t('components.databaseRestoreModal.failed'), e)
  } finally {
    restoring.value = false
  }
}

function onSkip() {
  forgetRestore()
  open.value = false
}
</script>

<template>
  <!-- only Skip closes it, so giving up on the restore is a choice the user makes -->
  <UModal
    :open="open"
    :title="$t('components.databaseRestoreModal.title')"
    :dismissible="false"
    :close="false"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.databaseRestoreModal.description') }}</p>
        <UFileUpload
          accept="application/json,.json"
          multiple
          reset
          :preview="false"
          class="mt-3 w-full"
          @update:model-value="onFiles"
        >
          <template #default="{ open: pickFiles }">
            <UButton
              block
              icon="material-symbols:upload-rounded"
              :loading="restoring"
              @click="pickFiles()"
            >
              {{ $t('components.databaseRestoreModal.restore') }}
            </UButton>
          </template>
        </UFileUpload>
        <UButton
          block
          color="neutral"
          variant="subtle"
          :disabled="restoring"
          @click="onSkip"
        >
          {{ $t('components.databaseRestoreModal.skip') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
