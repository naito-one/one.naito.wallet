<script setup lang="ts">
import * as schema from '~/db/schema'
import { deleteLabel } from '~/lib/labels'
import { runAfterRedraw } from '~/utils'

const label = defineModel<schema.Label | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(label)
useModalHistory(open)

const busy = ref(false)

async function onConfirm() {
  const deleted = label.value
  if (busy.value || !deleted) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await deleteLabel(deleted.id)
    label.value = null
  } catch (e) {
    failed(t('components.labelDeleteModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      $t('components.labelDeleteModal.title', { name: label?.name ?? '' })
    "
  >
    <template #body>
      <p v-if="label">
        {{ $t('components.labelDeleteModal.deleting') }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton color="neutral" block variant="soft" @click="label = null">
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onConfirm">
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
