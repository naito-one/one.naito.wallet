<script setup lang="ts">
import { selectWholeWallet, walletExportFile } from '~/lib/export'
import { session } from '~/lib/session'
import { walletContents } from '~/lib/wallet'
import { runAfterRedraw, saveFiles, type TextFile } from '~/utils'

defineProps<{ label: string; disabled?: boolean }>()

const exporting = defineModel<boolean>('exporting', { default: false })
/**
 * Names of the wallets the last export couldn't complete. Null before the user exported
 */
const incomplete = defineModel<string[] | null>('incomplete', {
  default: null,
})

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()
const { completeWallet } = useWalletCompletion()
// we only export stored wallets, so the placeholder name of unopened wallets is never used
const { items, keptOffline, queries } = useWalletItems('')

/**
 * Wallets stored on this device, but demos of made-up data. Unopened wallets are not stored, so they have nothing to export
 */
const wallets = computed(() =>
  queries.wallets.rows.value
    ?.filter(({ demo }) => !demo)
    .map(({ demo, ...wallet }) => wallet),
)
// a locked session has no items, but can still export the stored wallets
const loading = computed(
  () => !wallets.value || (session.value !== null && !items.value),
)

const exported = ref(false)

/**
 * Export every wallet this device holds, one file per wallet, saved together
 *
 * We first download the missing rows of each wallet when we can
 */
async function onExport() {
  const all = wallets.value
  if (exporting.value || !all) {
    return
  }
  // a disabled button would look like we keep the user from their data
  if (all.length === 0) {
    toast.add({
      title: t('components.walletExportAll.nothing'),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
    })
    return
  }
  exporting.value = true
  await runAfterRedraw()
  try {
    const missing: string[] = []
    const files: TextFile[] = []
    for (const wallet of all) {
      const item = items.value?.find((item) => item.wallet.id === wallet.id)
      const whole =
        keptOffline.value.has(wallet.id) ||
        (item !== undefined && (await completeWallet(item)))
      const contents = await walletContents(wallet.id)
      files.push(walletExportFile(wallet, selectWholeWallet(contents)))
      if (!whole) {
        missing.push(wallet.name)
      }
    }
    await saveFiles(files)
    incomplete.value = missing
    exported.value = true
  } catch (e) {
    failed(t('components.walletExportAll.failed'), e)
  } finally {
    exporting.value = false
  }
}
</script>
<template>
  <UButton
    :icon="
      exported
        ? 'material-symbols:check-rounded'
        : 'material-symbols:download-rounded'
    "
    :loading="exporting || loading"
    :disabled="disabled || exported"
    @click="onExport"
  >
    {{ exported ? $t('components.walletExportAll.exported') : label }}
  </UButton>
</template>
