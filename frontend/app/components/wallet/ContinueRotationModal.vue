<script setup lang="ts">
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const item = defineModel<WalletItem | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()
const { $rotation } = useNuxtApp()

const open = useTargetModal(item)

const busy = ref(false)

/**
 * Take the rotation flag over from the session that started the rotation on this device (docs/security-whitepaper.md, Section 8.3)
 */
async function onConfirm() {
  const continued = item.value
  if (busy.value || !continued) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    item.value = null
    await $rotation.takeOver(continued.wallet.id)
  } catch (e) {
    failed(t('components.walletContinueRotationModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.walletContinueRotationModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <p>
          {{
            $t('components.walletContinueRotationModal.warning', {
              name: item?.wallet.name,
            })
          }}
        </p>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="item = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.walletContinueRotationModal.continueTooltip')"
          >
            <UButton block :loading="busy" @click="onConfirm">
              {{ $t('components.walletContinueRotationModal.continue') }}
            </UButton>
          </UTooltip>
        </div>
      </div>
    </template>
  </UModal>
</template>
