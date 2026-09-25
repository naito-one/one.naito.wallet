<script setup lang="ts">
import { session } from '~/lib/session'
import { deleteWallet } from '~/lib/wallet'
import type { WalletItem } from '~/lib/walletStatus'
import { runAfterRedraw } from '~/utils'

const item = defineModel<WalletItem | null>({ required: true })

const failed = useErrorToast()

const open = useTargetModal(item)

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
    failed('Deleting failed', e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="item?.owner ? 'Delete wallet' : 'Leave wallet'"
  >
    <template #body>
      <div v-if="item" class="flex flex-col gap-3">
        <template v-if="item.owner">
          <p>
            Deleting "{{ item.wallet.name }}" removes it and everything in it
            from this device.
          </p>
          <p v-if="session && item.issued.length > 0">
            Everyone you shared it with loses it too, and stops receiving your
            changes. Whoever already has a copy on their device can decide to
            keep it, and nothing can be done about that.
          </p>
        </template>
        <p v-else>
          You are only removing your own access to "{{ item.wallet.name }}". Its
          owner keeps it, and can share it with you again.
        </p>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="item = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UButton color="error" block :loading="busy" @click="onConfirm">
            {{ item.owner ? 'Delete' : 'Leave' }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
