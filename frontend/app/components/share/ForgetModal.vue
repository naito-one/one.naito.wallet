<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { runAfterRedraw } from '~/utils'

const peer = defineModel<schema.KnownUser | null>({ required: true })

const open = useTargetModal(peer)

const busy = ref(false)

async function onConfirm() {
  const forgotten = peer.value
  if (busy.value || !forgotten) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await db
      .update(schema.knownUsers)
      .set({ deleted: true })
      .where(eq(schema.knownUsers.id, forgotten.id))
    peer.value = null
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal v-model:open="open" :title="$t('components.shareForgetModal.title')">
    <template #body>
      <div v-if="peer" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.shareForgetModal.warning', {
              nickname: peer.nickname,
            })
          }}
        </p>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="peer = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.shareForgetModal.forgetTooltip')"
          >
            <UButton color="error" block :loading="busy" @click="onConfirm">
              {{ $t('general.forget') }}
            </UButton>
          </UTooltip>
        </div>
      </div>
    </template>
  </UModal>
</template>
