<script setup lang="ts">
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { budgetsOnlyOn, deleteLabel } from '~/lib/labels'
import { runAfterRedraw } from '~/utils'

const label = defineModel<schema.Label | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(label)
useModalHistory(open)

/**
 * Number of budgets deleted with the label. Null while we count
 */
const budgets = ref<number | null>(null)

watch(
  label,
  async (counted) => {
    budgets.value = null
    if (!counted) {
      return
    }
    const ids = await budgetsOnlyOn(db, counted.id)
    // the modal may have closed or moved to another label while we counted
    if (label.value?.id === counted.id) {
      budgets.value = ids.length
    }
  },
  { immediate: true },
)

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
      <p v-if="budgets" class="mt-2">
        {{ $t('components.labelDeleteModal.budgets', budgets) }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton color="neutral" block variant="subtle" @click="label = null">
          {{ $t('general.cancel') }}
        </UButton>
        <UButton
          color="error"
          block
          :loading="busy || budgets === null"
          @click="onConfirm"
        >
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
