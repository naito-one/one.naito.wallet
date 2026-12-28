<script setup lang="ts">
import { unmigrated } from '~/db/database'
import {
  backUp,
  needsBackup,
  resetDatabase,
  type Backup,
} from '~/lib/rescue'
import { saveFile } from '~/utils'

const { t } = useI18n()
const failed = useErrorToast()

/**
 * True if this device holds wallets to back up. Null until we checked
 */
const hasWallets = ref<boolean | null>(null)
watch(
  unmigrated,
  async (connection) => {
    if (!connection) {
      return
    }
    try {
      hasWallets.value = await needsBackup(connection)
    } catch (e) {
      console.error('Failed to look for wallets to back up', e)
      // we can't rule out that there is something to lose
      hasWallets.value = true
    }
  },
  { immediate: true },
)

/**
 * The backup of every wallet. Null until we made it
 */
const backup = shallowRef<Backup | null>(null)
const saved = reactive(new Set<string>())
const listOpen = ref(false)
const backedUp = computed(
  () =>
    backup.value !== null &&
    backup.value.wallets.every((wallet) => saved.has(wallet.id)),
)
/**
 * True once a backup failed, so the user can still reset
 */
const backupFailed = ref(false)
const backingUp = ref(false)
const resetting = ref(false)

async function onBackUp() {
  const connection = unmigrated.value
  if (backup.value) {
    listOpen.value = true
    return
  }
  if (!connection || backingUp.value) {
    return
  }
  backingUp.value = true
  try {
    backup.value = await backUp(connection)
    listOpen.value = true
  } catch (e) {
    backupFailed.value = true
    failed(t('components.databaseRescueModal.backupFailed'), e)
  } finally {
    backingUp.value = false
  }
}

async function save(walletId: string) {
  const wallet = backup.value?.wallets.find((wallet) => wallet.id === walletId)
  if (!wallet) {
    return
  }
  try {
    await saveFile(wallet.file)
    saved.add(walletId)
  } catch (e) {
    backupFailed.value = true
    failed(t('components.databaseRescueModal.backupFailed'), e)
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
    :open="unmigrated !== undefined && hasWallets !== null"
    :title="$t('components.databaseRescueModal.title')"
    :dismissible="false"
    :close="false"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <template v-if="hasWallets">
          <p>{{ $t('components.databaseRescueModal.description') }}</p>
          <p>{{ $t('components.databaseRescueModal.steps') }}</p>
        </template>
        <p v-else>{{ $t('components.databaseRescueModal.nothingToBackUp') }}</p>
        <UButton
          v-if="hasWallets"
          block
          class="mt-3"
          :icon="
            backedUp
              ? 'material-symbols:check-rounded'
              : 'material-symbols:download-rounded'
          "
          :loading="backingUp"
          :disabled="backedUp"
          @click="onBackUp"
        >
          {{ $t('components.databaseRescueModal.backUp') }}
        </UButton>
        <UButton
          block
          color="error"
          variant="outline"
          icon="material-symbols:delete-outline-rounded"
          :disabled="hasWallets !== false && !backedUp && !backupFailed"
          :loading="resetting"
          @click="onReset"
        >
          {{ $t('components.databaseRescueModal.reset') }}
        </UButton>
      </div>
    </template>
  </UModal>
  <WalletExportListModal
    v-if="backup"
    v-model:open="listOpen"
    :title="$t('components.databaseRescueModal.backUp')"
    :wallets="backup.wallets"
    :saved="saved"
    :save="save"
  />
</template>
