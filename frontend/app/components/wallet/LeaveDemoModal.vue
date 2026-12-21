<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { deleteWallet } from '~/lib/wallet'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{ walletId: string }>()

/**
 * Whether we are deleting the wallet. The wallet layout reads it, so the wallet going missing doesn't show a toast
 */
const deleting = defineModel<boolean>('deleting', { required: true })

const { t } = useI18n()
const failed = useErrorToast()
const router = useRouter()

// where the user was going when we stopped them to ask
const target = ref<string | null>(null)
const open = useTargetModal(target)
useModalHistory(open, () => !deleting.value)

// true once the user answered, so the navigation they asked for goes through
let answered = false

// a demo is made up, so leaving it asks whether to delete it. We read the database, because logging out empties it before navigating
onScopeDispose(
  router.beforeEach(async (to, from) => {
    if (
      answered ||
      from.params.walletId !== props.walletId ||
      to.params.walletId === props.walletId
    ) {
      return
    }
    const demo = await db
      .select()
      .from(schema.demoWallets)
      .where(eq(schema.demoWallets.walletId, props.walletId))
    if (demo.length === 0) {
      return
    }
    target.value = to.fullPath
    return false
  }),
)

/**
 * Go where the user was going, past the question
 */
async function leave(to: string) {
  answered = true
  try {
    await navigateTo(to)
  } finally {
    answered = false
  }
}

async function keep() {
  if (target.value) {
    await leave(target.value)
  }
}

async function remove() {
  const to = target.value
  if (deleting.value || !to) {
    return
  }
  deleting.value = true
  await runAfterRedraw()
  try {
    await deleteWallet(props.walletId)
    await leave(to)
  } catch (e) {
    failed(t('components.walletLeaveDemoModal.failed'), e)
    deleting.value = false
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    :dismissible="!deleting"
    :close="!deleting"
    :title="$t('components.walletLeaveDemoModal.title')"
  >
    <template #body>
      <p>{{ $t('components.walletLeaveDemoModal.body') }}</p>
      <div class="mt-6 flex gap-2">
        <UButton
          color="neutral"
          block
          variant="soft"
          :disabled="deleting"
          @click="keep"
        >
          {{ $t('components.walletLeaveDemoModal.keep') }}
        </UButton>
        <UButton color="error" block :loading="deleting" @click="remove">
          {{ $t('general.delete') }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>
