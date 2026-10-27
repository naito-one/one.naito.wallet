<script setup lang="ts">
import { session } from '~/lib/session'
import { deleteWallet } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const item = defineModel<WalletItem | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(item)
useModalHistory(open)

const busy = ref(false)

async function onConfirm() {
  const deleted = item.value
  if (busy.value || !deleted) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await deleteWallet(deleted.wallet.id, deleted.held)
    item.value = null
  } catch (e) {
    failed(t('components.walletDeleteModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="
      item?.owner
        ? $t('components.walletDeleteModal.titleDelete')
        : $t('components.walletDeleteModal.titleLeave')
    "
  >
    <template #body>
      <div v-if="item" class="flex flex-col gap-3">
        <template v-if="item.owner">
          <p>
            {{
              $t('components.walletDeleteModal.deleting', {
                name: item.wallet.name,
              })
            }}
          </p>
          <p v-if="session && item.issued.length > 0">
            {{ $t('components.walletDeleteModal.shared') }}
          </p>
        </template>
        <p v-else>
          {{
            $t('components.walletDeleteModal.leaving', {
              name: item.wallet.name,
            })
          }}
        </p>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="item = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="
              item.owner
                ? $t('components.walletDeleteModal.deleteTooltip')
                : $t('components.walletDeleteModal.leaveTooltip')
            "
          >
            <UButton color="error" block :loading="busy" @click="onConfirm">
              {{ item.owner ? $t('general.delete') : $t('general.leave') }}
            </UButton>
          </UTooltip>
        </div>
      </div>
    </template>
  </UModal>
</template>
