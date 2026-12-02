<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { runAfterRedraw } from '~/utils'

const template = defineModel<schema.ImportTemplate | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()

const open = useTargetModal(template)
useModalHistory(open)

const busy = ref(false)

async function onConfirm() {
  const deleted = template.value
  if (busy.value || !deleted) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await db
      .update(schema.importTemplates)
      .set({ deleted: true })
      .where(eq(schema.importTemplates.id, deleted.id))
    template.value = null
  } catch (e) {
    failed(t('components.importTemplateDeleteModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      $t('components.importTemplateDeleteModal.title', {
        name:
          template?.name ??
          $t('general.unnamedTemplate', {
            sheet: template?.mapping.sheet ?? '',
          }),
      })
    "
  >
    <template #body>
      <p>
        {{ $t('components.importTemplateDeleteModal.deleting') }}
      </p>
      <div class="mt-6 flex gap-2">
        <UButton color="neutral" block variant="soft" @click="template = null">
          {{ $t('general.cancel') }}
        </UButton>
        <UButton color="error" block :loading="busy" @click="onConfirm">
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
