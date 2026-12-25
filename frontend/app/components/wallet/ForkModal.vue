<script setup lang="ts">
import type { WalletItem } from '~/lib/walletItem'

const item = defineModel<WalletItem | null>({ required: true })

const { busy } = defineProps<{ busy: boolean }>()

const emit = defineEmits<{ confirm: [item: WalletItem] }>()

const open = useTargetModal(item)
useModalHistory(open)

function onConfirm() {
  const forked = item.value
  if (busy || !forked) {
    return
  }
  emit('confirm', forked)
}
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.walletForkModal.title')">
    <template #body>
      <div v-if="item" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.walletForkModal.incomplete', {
              name: item.wallet.name,
            })
          }}
        </p>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="subtle" @click="item = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UButton block :loading="busy" @click="onConfirm">
            {{ $t('components.walletForkModal.fork') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
