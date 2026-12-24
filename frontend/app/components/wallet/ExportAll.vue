<script setup lang="ts">
import { selectWholeWallet, walletExportFile } from '~/lib/export'
import { session } from '~/lib/session'
import { walletContents } from '~/lib/wallet'
import { runAfterRedraw, saveFile } from '~/utils'

// the attributes style the button, not the modal
defineOptions({ inheritAttrs: false })
defineProps<{ label: string; disabled?: boolean; tooltip?: string }>()
const emit = defineEmits<{
  /**
   * The list of wallets closed, whether the user saved all of them or not
   */
  closed: []
}>()

/**
 * Names of the saved wallets we couldn't complete. Null before the user saved one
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

const open = ref(false)
const saved = reactive(new Set<string>())
const exported = computed(
  () =>
    wallets.value !== undefined &&
    wallets.value.length > 0 &&
    wallets.value.every((wallet) => saved.has(wallet.id)),
)

watch(open, (value) => {
  if (!value) {
    emit('closed')
  }
})

function onOpen() {
  // a disabled button would look like we keep the user from their data
  if (wallets.value?.length === 0) {
    toast.add({
      title: t('components.walletExportAll.nothing'),
      color: 'info',
      icon: 'material-symbols:info-outline-rounded',
    })
    return
  }
  open.value = true
}

/**
 * Save the file of a wallet, after downloading its missing rows when we can
 */
async function save(walletId: string) {
  const wallet = wallets.value?.find((wallet) => wallet.id === walletId)
  if (!wallet) {
    return
  }
  await runAfterRedraw()
  try {
    const item = items.value?.find((item) => item.wallet.id === wallet.id)
    const whole =
      keptOffline.value.has(wallet.id) ||
      (item !== undefined && (await completeWallet(item)))
    const contents = await walletContents(wallet.id)
    await saveFile(walletExportFile(wallet, selectWholeWallet(contents)))
    saved.add(wallet.id)
    incomplete.value = whole
      ? (incomplete.value ?? [])
      : [...(incomplete.value ?? []), wallet.name]
  } catch (e) {
    failed(t('components.walletExportAll.failed'), e)
  }
}
</script>
<template>
  <UTooltip :text="tooltip" :disabled="!tooltip">
    <UButton
      v-bind="$attrs"
      :icon="
        exported
          ? 'material-symbols:check-rounded'
          : 'material-symbols:download-rounded'
      "
      :loading="loading"
      :disabled="disabled || exported"
      @click="onOpen"
    >
      {{ exported ? $t('components.walletExportAll.exported') : label }}
    </UButton>
  </UTooltip>
  <WalletExportListModal
    v-if="wallets"
    v-model:open="open"
    :title="label"
    :wallets="wallets"
    :saved="saved"
    :save="save"
  />
</template>
