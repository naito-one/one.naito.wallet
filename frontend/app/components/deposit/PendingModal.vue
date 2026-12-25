<script setup lang="ts">
import type { deposits } from '~/lib/client'
import { authenticatedClient } from '~/lib/session'
import type { Instructions } from './InstructionsModal.vue'

const open = defineModel<boolean>('open', { required: true })
useModalHistory(open)

defineProps<{
  deposits: deposits.DepositView[]
}>()

const emit = defineEmits<{
  /**
   * The user asked how to pay a deposit by hand again
   */
  instructions: [instructions: Instructions]
  /**
   * The deposit was cancelled on the server
   */
  cancelled: [id: string]
}>()

const client = authenticatedClient()

const { t } = useI18n()
const failed = useErrorToast()

/**
 * Ids of the deposits being cancelled
 */
const cancelling = reactive(new Set<string>())

async function cancel(id: string) {
  if (cancelling.has(id)) {
    return
  }
  cancelling.add(id)
  try {
    await client.deposits.cancel(id)
    emit('cancelled', id)
  } catch (err) {
    failed(t('components.depositPendingModal.cancelFailed'), err)
  } finally {
    cancelling.delete(id)
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="t('components.depositPendingModal.title')"
  >
    <template #body>
      <p class="text-muted">
        {{ t('components.depositPendingModal.description') }}
      </p>
      <ul class="mt-6 flex flex-col gap-2">
        <DepositEntry
          v-for="deposit of deposits"
          :key="deposit.id"
          :item="deposit"
          :cancelling="cancelling.has(deposit.id)"
          @cash="emit('instructions', { method: 'cash', deposit })"
          @iban="emit('instructions', { method: 'iban', deposit })"
          @delete="cancel(deposit.id)"
        />
      </ul>
      <UButton
        color="neutral"
        variant="subtle"
        block
        class="mt-6"
        @click="open = false"
      >
        {{ t('general.close') }}
      </UButton>
    </template>
  </UModal>
</template>
