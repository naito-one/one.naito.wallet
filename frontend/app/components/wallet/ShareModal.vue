<script setup lang="ts">
import { and, eq } from 'drizzle-orm'
import * as z from 'zod'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { issuedFor, reverify, shareWallet } from '~/lib/session'
import type { WalletItem } from '~/lib/walletItem'
import { unpaid } from '~/lib/subscription'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
const item = defineModel<WalletItem | null>({ required: true })
const emit = defineEmits<{
  revoke: [grant: schema.WalletGrant]
  shareAgain: [grant: schema.KeptGrant]
}>()

const { t } = useI18n()
const failed = useErrorToast()
const accessLevelLabel = useAccessLevelLabel()

const open = useTargetModal(item)
useModalHistory(open)

const formSchema = computed(() =>
  z.object({
    userId: coercedString.pipe(
      z.string().nonempty({ error: t('validation.nonempty') }),
    ),
    accessLevel: z.enum(['read', 'write']),
  }),
)

type Schema = z.output<typeof formSchema.value>

const state = reactive<Schema>({
  userId: '',
  accessLevel: 'read',
})

watch(item, () => {
  state.userId = ''
  state.accessLevel = 'read'
})

const busy = ref(false)

function nickname(peerId: string) {
  return props.peers.find((p) => p.userId === peerId)?.nickname ?? peerId
}

/**
 * Grant a known user access, replacing their existing grant
 *
 * If our last grant to them wasn't issued for their current keys, we write nothing. We ask the owner to confirm a rotation instead, and the rotation grants them the new key only (docs/security-whitepaper.md, Section 5.4)
 */
async function onSubmit() {
  const shared = item.value
  const own = shared?.held
  const peer = props.peers.find((p) => p.userId === state.userId)
  if (busy.value || !shared || !own || !peer) {
    return
  }
  busy.value = true
  // make sure we draw the submit button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const [existing] = await db
      .select()
      .from(schema.walletGrants)
      .where(
        and(
          eq(schema.walletGrants.walletId, shared.wallet.id),
          eq(schema.walletGrants.userId, peer.userId),
        ),
      )
      .limit(1)
    if (existing && !issuedFor(existing, peer)) {
      // a key change fails here, instead of the rotation dropping the peer silently
      await reverify(peer)
      emit('shareAgain', {
        id: existing.id,
        userId: peer.userId,
        accessLevel: state.accessLevel,
      })
      return
    }
    const grant = await shareWallet(own, peer, state.accessLevel, existing)
    if (existing) {
      await db
        .update(schema.walletGrants)
        .set({ ...grant, deleted: false })
        .where(eq(schema.walletGrants.id, existing.id))
    } else {
      await db.insert(schema.walletGrants).values(grant)
    }
    item.value = null
  } catch (e) {
    failed(t('components.walletShareModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="
      $t('components.walletShareModal.title', { name: item?.wallet.name })
    "
  >
    <template #body>
      <div v-if="item" class="flex flex-col gap-4">
        <p v-if="unpaid" class="text-warning">
          {{ $t('errors.paymentRequired') }}
        </p>
        <ul v-if="item.issued.length" class="flex flex-col gap-2">
          <li
            v-for="grant of item.issued"
            :key="grant.id"
            class="flex items-center gap-2"
          >
            <span class="grow truncate">
              {{ nickname(grant.userId) }}, {{ accessLevelLabel(grant) }}
            </span>
            <UTooltip
              arrow
              :text="$t('components.walletShareModal.revokeTooltip')"
            >
              <UButton
                color="neutral"
                variant="ghost"
                :disabled="unpaid"
                @click="emit('revoke', grant)"
              >
                {{ $t('general.revoke') }}
              </UButton>
            </UTooltip>
          </li>
        </ul>
        <p v-if="!peers.length">
          {{ $t('components.walletShareModal.noPeers') }}
        </p>
        <UForm
          v-else
          :schema="formSchema"
          :state="state"
          @submit="onSubmit"
          class="flex gap-2"
        >
          <UFormField name="userId" class="grow">
            <USelect
              v-model="state.userId"
              :items="
                peers.map((p) => ({
                  label: $t('components.walletShareModal.peerOption', {
                    nickname: p.nickname,
                    version: p.version,
                  }),
                  value: p.userId,
                }))
              "
              :placeholder="$t('components.walletShareModal.peer')"
              class="w-full"
            />
          </UFormField>
          <UFormField name="accessLevel">
            <USelect
              v-model="state.accessLevel"
              :items="[
                { label: $t('general.accessLevel.read'), value: 'read' },
                { label: $t('general.accessLevel.write'), value: 'write' },
              ]"
            />
          </UFormField>
          <UTooltip
            arrow
            :text="$t('components.walletShareModal.shareTooltip')"
          >
            <UButton type="submit" :loading="busy" :disabled="unpaid">
              {{ $t('general.share') }}
            </UButton>
          </UTooltip>
        </UForm>
      </div>
    </template>
  </UModal>
</template>
