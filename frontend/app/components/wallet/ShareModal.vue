<script setup lang="ts">
import { until } from '@vueuse/core'
import { and, eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { issuedFor, reverify, shareWallet } from '~/lib/session'
import type { AccessLevel } from '~/lib/crypto/grant'
import type { WalletItem } from '~/lib/walletItem'
import { unpaid } from '~/lib/subscription'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
const item = defineModel<WalletItem | null>({ required: true })
const emit = defineEmits<{
  revoke: [grant: schema.WalletGrant]
  shareAgain: [grant: schema.KeptGrant]
  rotate: []
}>()

const { t } = useI18n()
const failed = useErrorToast()
const toast = useToast()
const { levelOf } = useAccessLevels()

const open = useTargetModal(item)
useModalHistory(open)

const localePath = useLocalePath()

/**
 * The user we are sharing the wallet with right now, if any
 */
const sharingWith = ref<string | null>(null)
const adding = ref(false)

function peerOf(userId: string) {
  return props.peers.find((p) => p.userId === userId)
}

const grantees = computed(() =>
  (item.value?.issued ?? []).map((grant) => ({
    grant,
    peer: peerOf(grant.userId),
  })),
)

const checks = usePeerChecks(
  computed(() => grantees.value.flatMap(({ peer }) => (peer ? [peer] : []))),
)

// someone who already has access changes their access level in the list instead
const addable = computed(() =>
  props.peers.filter(
    (peer) => !item.value?.issued.some((grant) => grant.userId === peer.userId),
  ),
)

/**
 * True while the form is open because the wallet was shared with nobody, so the user never saw the list
 */
const addingFirst = ref(false)

// with nobody to list yet, adding someone is the only thing to do here
watch(open, (opened) => {
  if (
    opened &&
    !grantees.value.length &&
    addable.value.length &&
    !unpaid.value
  ) {
    adding.value = addingFirst.value = true
  }
})

// the user came for the form only, so closing it closes the list too, after a share or not
watch(adding, (value) => {
  if (!value && addingFirst.value) {
    addingFirst.value = false
    item.value = null
  }
})

/**
 * Grant a known user access, replacing their existing grant
 *
 * If our last grant to them wasn't issued for their current keys, we write nothing. We ask the owner to confirm a rotation instead, and the rotation grants them the new key only (docs/security-whitepaper.md, Section 5.4)
 *
 * @returns Whether we granted the access or asked for the rotation
 */
async function share(userId: string, accessLevel: AccessLevel) {
  const shared = item.value
  const own = shared?.held
  const peer = peerOf(userId)
  if (sharingWith.value || !shared || !own || !peer) {
    return false
  }
  sharingWith.value = userId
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
        accessLevel,
      })
      return true
    }
    const grant = await shareWallet(own, peer, accessLevel, existing)
    if (existing) {
      await db
        .update(schema.walletGrants)
        .set({ ...grant, deleted: false })
        .where(eq(schema.walletGrants.id, existing.id))
    } else {
      await db.insert(schema.walletGrants).values(grant)
    }
    // the list shows the old level until the wallet's grants reload, so we keep the spinner until then
    await until(
      () =>
        !item.value ||
        item.value.issued.some(
          (g) => g.userId === userId && g.accessLevel === accessLevel,
        ),
    ).toBe(true)
    // the level picked in the list saves at once, so we confirm it. A grant added through the form shows up in the list instead
    if (existing && !existing.deleted) {
      toast.add({
        title: t('components.walletShareModal.levelChanged', {
          nickname: peer.nickname,
          level: levelOf({ accessLevel }).label,
        }),
        color: 'success',
        icon: 'material-symbols:check-circle-outline-rounded',
      })
    }
    return true
  } catch (e) {
    failed(t('components.walletShareModal.failed'), e)
    return false
  } finally {
    sharingWith.value = null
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
        <ul v-if="grantees.length" class="flex flex-col gap-2">
          <li v-for="{ grant, peer } of grantees" :key="grant.id">
            <ShareKnownUser
              v-if="peer"
              :peer="peer"
              :check="checks.get(peer.id)"
            >
              <ShareAccessLevel
                :model-value="grant.accessLevel as AccessLevel"
                :disabled="unpaid"
                :loading="sharingWith === grant.userId"
                icon-only
                @update:model-value="share(grant.userId, $event)"
              />
              <IconButton
                :label="$t('components.walletShareModal.revoke')"
                color="neutral"
                variant="ghost"
                class="w-13 justify-center rounded-none rounded-e-md"
                icon="material-symbols:block-outline"
                :disabled="unpaid"
                @click="emit('revoke', grant)"
              />
            </ShareKnownUser>
            <!-- a grant to someone we no longer know can only be revoked -->
            <div v-else class="bg-elevated flex items-center rounded-md">
              <span class="grow truncate p-4">{{ grant.userId }}</span>
              <IconButton
                :label="$t('components.walletShareModal.revoke')"
                color="neutral"
                variant="ghost"
                class="w-13 justify-center self-stretch rounded-none rounded-e-md"
                icon="material-symbols:block-outline"
                :disabled="unpaid"
                @click="emit('revoke', grant)"
              />
            </div>
          </li>
        </ul>
        <p
          v-else
          class="text-muted flex h-14 items-center justify-center italic"
        >
          {{ $t('components.walletShareModal.empty') }}
        </p>
        <!-- every known user has access already, or there is none -->
        <UButton
          v-if="!addable.length"
          :to="localePath('/share')"
          color="neutral"
          variant="soft"
          block
        >
          {{ $t('components.walletShareModal.addPeer') }}
        </UButton>
        <UButton v-else block :disabled="unpaid" @click="adding = true">
          {{ $t('components.walletShareModal.add') }}
        </UButton>
        <UTooltip arrow :text="$t('components.walletShareModal.rotateTooltip')">
          <UButton
            color="neutral"
            variant="soft"
            block
            leading-icon="material-symbols:lock-reset-rounded"
            :disabled="unpaid"
            @click="emit('rotate')"
          >
            {{ $t('components.walletShareModal.rotate') }}
          </UButton>
        </UTooltip>
        <WalletShareFormModal
          v-model:open="adding"
          :peers="addable"
          :busy="sharingWith !== null"
          :share="share"
        />
      </div>
    </template>
  </UModal>
</template>
