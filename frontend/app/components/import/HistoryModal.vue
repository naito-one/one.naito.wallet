<script setup lang="ts">
import { not } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

useModalHistory(open)

const busy = ref(false)

async function onConfirm() {
  if (busy.value) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await db
      .update(schema.importTemplates)
      .set({ deleted: true })
      .where(not(schema.importTemplates.deleted))
    open.value = false
  } catch (e) {
    failed(t('components.importHistoryModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="$t('components.importHistoryModal.title')"
  >
    <template #body>
      <p>{{ $t('components.importHistoryModal.description') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton color="neutral" block variant="subtle" @click="open = false">
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onConfirm">
          {{ $t('components.importHistoryModal.forget') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
