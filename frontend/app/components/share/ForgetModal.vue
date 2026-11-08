<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { session } from '~/lib/session'
import { unpaid } from '~/lib/subscription'
import { deleteWallet } from '~/lib/wallet'
import { canModify, type WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  /**
   * Undefined until loaded
   */
  items: WalletItem[] | undefined
  peers: schema.KnownUser[]
  /**
   * Whether the wallets and grants are still syncing, so the lists may be incomplete
   */
  loading: boolean
}>()
const peer = defineModel<schema.KnownUser | null>({ required: true })

const { t } = useI18n()
const accessLevelLabel = useAccessLevelLabel()
const failed = useErrorToast()
const { $sync } = useNuxtApp()

const open = useTargetModal(peer)

const { taken, shared, keep, checks, rotate } = useSharedRotation({
  peer,
  items: () => props.items,
  loading: () => props.loading,
  peers: () => props.peers,
  rotates: (grant, forgotten) => grant.userId === forgotten.userId,
  kept: (grant, forgotten) => grant.userId !== forgotten.userId,
})

/**
 * Wallets the forgotten peer shared with the user, frozen with `shared`
 */
const received = computed(() => {
  const forgotten = peer.value
  return forgotten
    ? (taken.value ?? []).filter(
        (item) =>
          item.held?.grantedBy === forgotten.userId && !item.held.deleted,
      )
    : []
})

/**
 * Whether to leave each wallet the forgotten peer shared, by wallet id
 */
const leave = reactive<Record<string, boolean>>({})

/**
 * Wallets already left, so a retry continues where it failed
 */
const left = ref<string[]>([])

const busy = ref(false)
useModalHistory(open, () => !busy.value)
const progress = ref('')

watch(taken, () => {
  for (const key of Object.keys(leave)) {
    delete leave[key]
  }
  for (const item of received.value) {
    leave[item.wallet.id] = false
  }
  left.value = []
})

/**
 * Reason the user can't forget the peer yet. Empty if they can
 *
 * Forgetting rotates every wallet shared with the peer, so it has the same requirements as a rotation
 */
const blocked = computed(() => {
  if (!taken.value) {
    return t('components.shareForgetModal.blockedSyncing')
  }
  if (shared.value.length === 0) {
    return ''
  }
  if (!session.value?.trusted) {
    return t('components.shareForgetModal.blockedUntrusted')
  }
  if (unpaid.value) {
    return t('errors.paymentRequired')
  }
  if (!$sync.status.online) {
    return t('components.shareForgetModal.blockedOffline')
  }
  if (shared.value.some(({ item }) => !canModify(item))) {
    return t('components.shareForgetModal.blockedUnavailable')
  }
  return ''
})

/**
 * Rotate the wallets shared with the peer, leave the checked wallets they shared, then forget them (docs/security-whitepaper.md, Section 8.3)
 *
 * On failure the modal stays open, and confirming again continues where it stopped
 */
async function onConfirm() {
  const forgotten = peer.value
  if (busy.value || !forgotten || blocked.value) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await rotate((item, i) => {
      progress.value = t('components.shareForgetModal.rotating', {
        name: item.wallet.name,
        current: i + 1,
        total: shared.value.length,
      })
    })
    for (const item of received.value) {
      const walletId = item.wallet.id
      if (!leave[walletId] || left.value.includes(walletId)) {
        continue
      }
      progress.value = t('components.shareForgetModal.leaving', {
        name: item.wallet.name,
      })
      await deleteWallet(walletId, item.held)
      left.value.push(walletId)
    }
    progress.value = t('components.shareForgetModal.forgetting', {
      nickname: forgotten.nickname,
    })
    await db
      .update(schema.knownUsers)
      .set({ deleted: true })
      .where(eq(schema.knownUsers.id, forgotten.id))
    peer.value = null
  } catch (e) {
    failed(t('components.shareForgetModal.failed'), e)
  } finally {
    busy.value = false
    progress.value = ''
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="$t('components.shareForgetModal.title')"
  >
    <template #body>
      <div v-if="peer" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.shareForgetModal.warning', {
              nickname: peer.nickname,
            })
          }}
        </p>

        <template v-if="shared.length">
          <p>
            {{
              $t('components.shareForgetModal.shared', {
                nickname: peer.nickname,
              })
            }}
          </p>
          <!-- list everyone keeping access, so the user can spot a replayed known user -->
          <i18n-t keypath="components.shareForgetModal.verify" tag="p">
            <template v-slot:more>
              <UTooltip arrow :text="$t('general.threatModel')">
                <ULink
                  class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                  ><UIcon name="material-symbols:open-in-new-rounded" />
                  {{ $t('general.learnMore') }}</ULink
                >
              </UTooltip>
            </template>
          </i18n-t>
          <div v-for="{ item, issued } of shared" :key="item.wallet.id">
            <h3 class="mb-2 font-semibold">
              {{ $t('general.walletHeading', { name: item.wallet.name }) }}
            </h3>
            <ul class="flex flex-col gap-2">
              <li
                v-for="{ grant, peer: holder } of issued"
                :key="grant.id"
                class="flex items-center gap-2"
              >
                <ShareKnownUser
                  :peer="holder"
                  :check="checks.get(holder.id)"
                  :can-forget="false"
                  class="grow"
                />
                <span>{{ accessLevelLabel(grant) }}</span>
                <UCheckbox
                  v-model="keep[grant.id]"
                  size="xl"
                  :disabled="busy || grant.userId === peer.userId"
                />
              </li>
            </ul>
          </div>
        </template>

        <template v-if="received.length">
          <p>
            {{
              $t('components.shareForgetModal.received', {
                nickname: peer.nickname,
              })
            }}
          </p>
          <ul class="flex flex-col gap-2">
            <li v-for="item of received" :key="item.wallet.id">
              <UCheckbox
                v-model="leave[item.wallet.id]"
                size="xl"
                :disabled="busy"
                :label="item.wallet.name"
                :description="$t('components.shareForgetModal.leaveWallet')"
              />
            </li>
          </ul>
        </template>

        <p v-if="blocked" class="text-warning">{{ blocked }}</p>

        <div v-if="!progress" class="mt-3 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            :disabled="busy"
            @click="peer = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.shareForgetModal.forgetTooltip')"
          >
            <UButton
              color="error"
              block
              :loading="busy"
              :disabled="Boolean(blocked)"
              @click="onConfirm"
            >
              {{ $t('general.forget') }}
            </UButton>
          </UTooltip>
        </div>
        <template v-else>
          <div
            class="stripes stripes-scroll bg-good mt-3 flex h-9 w-full items-center justify-center rounded-md"
          >
            <span class="z-10 text-center"> {{ progress }} </span>
          </div>
          <p class="text-muted text-sm">
            {{
              $t('components.shareForgetModal.pending', {
                count: $sync.status.pending,
              })
            }}
          </p>
        </template>
      </div>
    </template>
  </UModal>
</template>
