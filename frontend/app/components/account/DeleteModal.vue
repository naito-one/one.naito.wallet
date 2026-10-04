<script setup lang="ts">
import { deleteAccount, type AccountWithBalance } from '~/lib/accounts'
import { runAfterRedraw } from '~/utils'

const account = defineModel<AccountWithBalance | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(account)

const busy = ref(false)

async function onConfirm() {
  const toDelete = account.value
  if (busy.value || !toDelete) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await deleteAccount(toDelete.id)
    account.value = null
  } catch (e) {
    failed(t('components.accountDeleteModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.accountDeleteModal.title')"
  >
    <template #body>
      <div v-if="account" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.accountDeleteModal.deleting', {
              name: account.name,
            })
          }}
        </p>
        <p>{{ $t('components.accountDeleteModal.records') }}</p>
      </div>
      <div class="mt-6 flex gap-2">
        <UButton color="neutral" block variant="soft" @click="account = null">
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onConfirm">
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
