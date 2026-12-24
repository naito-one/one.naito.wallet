<script setup lang="ts">
import { unmigrated } from '~/db/database'
import { backUp, resetDatabase, type Backup } from '~/lib/rescue'
import { saveFiles } from '~/utils'

const { t } = useI18n()
const failed = useErrorToast()

/**
 * The backup the user downloaded. Null before
 */
const backup = shallowRef<Backup | null>(null)
/**
 * True once a backup failed, so the user can still reset
 */
const backupFailed = ref(false)
const backingUp = ref(false)
const resetting = ref(false)

async function onBackUp() {
  const connection = unmigrated.value
  if (!connection || backingUp.value) {
    return
  }
  backingUp.value = true
  try {
    const made = await backUp(connection)
    await saveFiles(made.files)
    backup.value = made
  } catch (e) {
    backupFailed.value = true
    failed(t('components.databaseRescueModal.backupFailed'), e)
  } finally {
    backingUp.value = false
  }
}

async function onReset() {
  const connection = unmigrated.value
  if (!connection) {
    return
  }
  resetting.value = true
  try {
    // without a backup, there is nothing to restore
    await resetDatabase(connection, backup.value?.unsynced ?? [])
  } catch (e) {
    failed(t('components.databaseRescueModal.resetFailed'), e)
    resetting.value = false
  }
}
</script>

<template>
  <!-- not dismissable: the app can't show anything until the local database is reset -->
  <UModal
    :open="unmigrated !== undefined"
    :title="$t('components.databaseRescueModal.title')"
    :dismissible="false"
    :close="false"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>{{ $t('components.databaseRescueModal.description') }}</p>
        <p>{{ $t('components.databaseRescueModal.steps') }}</p>
        <UButton
          block
          class="mt-3"
          icon="material-symbols:download-rounded"
          :loading="backingUp"
          @click="onBackUp"
        >
          {{ $t('components.databaseRescueModal.backUp') }}
        </UButton>
        <UButton
          block
          color="error"
          variant="outline"
          icon="material-symbols:delete-outline-rounded"
          :disabled="!backup && !backupFailed"
          :loading="resetting"
          @click="onReset"
        >
          {{ $t('components.databaseRescueModal.reset') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
