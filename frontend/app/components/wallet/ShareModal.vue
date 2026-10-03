<script setup lang="ts">
import { and, eq } from 'drizzle-orm'
import * as z from 'zod'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { issuedFor, shareWallet } from '~/lib/session'
import type { WalletItem } from '~/lib/walletItem'
import { coercedString, runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
const item = defineModel<WalletItem | null>({ required: true })
const emit = defineEmits<{ revoke: [grant: schema.WalletGrant] }>()

const { t } = useI18n()
const failed = useErrorToast()
const accessLevelLabel = useAccessLevelLabel()
const { $rotation } = useNuxtApp()

const open = useTargetModal(item)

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
 * Grant a known user access, replacing the grant they already hold from us, since the server keeps one per user and wallet
 *
 * If that known user has changed their password since it was last shared, also rotates the domain key of the wallet. The key of a wallet shared with a user who changes their password or shouldn't have access anymore should always be rotated (docs/security-whitepaper.md, Section 5.4). This function does it autmatically for the case where we want to share it again with them under their new keys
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
    const grant = await shareWallet(own, peer, state.accessLevel, existing)
    let id: string
    if (existing) {
      await db
        .update(schema.walletGrants)
        .set({ ...grant, deleted: false })
        .where(eq(schema.walletGrants.id, existing.id))
      id = existing.id
    } else {
      const [inserted] = await db
        .insert(schema.walletGrants)
        .values(grant)
        .returning({ id: schema.walletGrants.id })
      id = inserted!.id
    }
    item.value = null
    if (existing && !issuedFor(existing, peer)) {
      // everyone the owner was shown keeps access, plus the peer that was just added
      const kept = [
        ...shared.issued.filter((g) => g.userId !== peer.userId),
        { id, userId: peer.userId, accessLevel: state.accessLevel },
      ].map(({ id, userId, accessLevel }) => ({ id, userId, accessLevel }))
      await $rotation.rotate(shared.wallet.id, kept)
    }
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
            <UButton type="submit" :loading="busy">
              {{ $t('general.share') }}
            </UButton>
          </UTooltip>
        </UForm>
      </div>
    </template>
  </UModal>
</template>
