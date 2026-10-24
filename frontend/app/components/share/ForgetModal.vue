<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { session } from '~/lib/session'
import { deleteWallet } from '~/lib/wallet'
import { canModify, type WalletItem } from '~/lib/walletItem'
import { PARENT_TABLES } from '~/sync/registry'
import { quotedList, runAfterRedraw } from '~/utils'

const props = defineProps<{
  items: WalletItem[]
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
const { $sync, $rotation } = useNuxtApp()
const { completeWallet } = useWalletCompletion()

const open = useTargetModal(peer)

/**
 * Wallet the user shared with the forgotten peer, with every grant the user issued on it
 */
interface Shared {
  item: WalletItem
  issued: { grant: schema.WalletGrant; peer: schema.KnownUser }[]
}

/**
 * Wallets the user shared with the forgotten peer, frozen when the modal opens, so we act on what the user saw
 */
const shared = ref<Shared[]>([])
/**
 * Wallets the forgotten peer shared with the user, frozen when the modal opens
 */
const received = ref<WalletItem[]>([])

/**
 * Unique peers holding grants on the shared wallets
 */
const sharedPeers = computed(() => [
  ...new Map(
    shared.value.flatMap(({ issued }) =>
      issued.map(({ peer }) => [peer.id, peer] as const),
    ),
  ).values(),
])

const checks = usePeerChecks(sharedPeers)

/**
 * Whether each grant on a shared wallet is kept through the rotation, by grant id. Always false for the forgotten peer
 */
const keep = reactive<Record<string, boolean>>({})
/**
 * Whether to leave each wallet the forgotten peer shared, by wallet id
 */
const leave = reactive<Record<string, boolean>>({})

/**
 * Wallets already rotated or left, so a retry continues where it failed
 */
const done = reactive({ rotated: [] as string[], left: [] as string[] })

/**
 * Names of the checked wallets we couldn't fully download. Once set, confirming again leaves them anyway
 */
const incomplete = ref<string[]>([])

// a wallet checked after the warning is downloaded first too
watch(leave, () => {
  incomplete.value = []
})

const busy = ref(false)
const progress = ref('')

watch(peer, (forgotten) => {
  for (const key of Object.keys(keep)) {
    delete keep[key]
  }
  for (const key of Object.keys(leave)) {
    delete leave[key]
  }
  done.rotated = []
  done.left = []
  incomplete.value = []
  if (!forgotten) {
    shared.value = []
    received.value = []
    return
  }
  shared.value = props.items
    .filter(
      (item) =>
        item.owner &&
        item.issued.some((grant) => grant.userId === forgotten.userId),
    )
    .map((item) => ({
      item,
      // drop grants of previously forgotten users, because we can't verify their keys anymore
      issued: item.issued.flatMap((grant) => {
        const holder = props.peers.find((p) => p.userId === grant.userId)
        return holder ? [{ grant, peer: holder }] : []
      }),
    }))
  received.value = props.items.filter(
    (item) => item.held?.grantedBy === forgotten.userId && !item.held.deleted,
  )
  for (const { issued } of shared.value) {
    for (const { grant } of issued) {
      keep[grant.id] = grant.userId !== forgotten.userId
    }
  }
  for (const item of received.value) {
    leave[item.wallet.id] = false
  }
})

/**
 * Reason the user can't forget the peer yet. Empty if they can
 *
 * Forgetting rotates every wallet shared with the peer, so it has the same requirements as a rotation
 */
const blocked = computed(() => {
  if (props.loading) {
    return t('components.shareForgetModal.blockedSyncing')
  }
  if (shared.value.length === 0) {
    return ''
  }
  if (!session.value?.trusted) {
    return t('components.shareForgetModal.blockedUntrusted')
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
    // we download before changing anything, so the user decides on the warning first
    if (incomplete.value.length === 0) {
      const missing: string[] = []
      for (const item of received.value) {
        if (!leave[item.wallet.id] || done.left.includes(item.wallet.id)) {
          continue
        }
        progress.value = t('components.shareForgetModal.downloading', {
          name: item.wallet.name,
        })
        if (!(await completeWallet(item, PARENT_TABLES))) {
          missing.push(item.wallet.name)
        }
      }
      if (missing.length > 0) {
        incomplete.value = missing
        return
      }
    }
    for (const [i, { item, issued }] of shared.value.entries()) {
      const walletId = item.wallet.id
      if (done.rotated.includes(walletId)) {
        continue
      }
      progress.value = t('components.shareForgetModal.rotating', {
        name: item.wallet.name,
        current: i + 1,
        total: shared.value.length,
      })
      // the users and access levels the user saw, even if the grants changed since
      const kept = issued
        .filter(({ grant }) => keep[grant.id])
        .map(({ grant: { id, userId, accessLevel } }) => ({
          id,
          userId,
          accessLevel,
        }))
      // a rotation left by an ended session has to be taken over first
      if ($rotation.status.stuck.includes(walletId)) {
        await $rotation.takeOver(walletId)
      } else {
        await $rotation.rotate(walletId, kept)
      }
      done.rotated.push(walletId)
    }
    for (const item of received.value) {
      const walletId = item.wallet.id
      if (!leave[walletId] || done.left.includes(walletId)) {
        continue
      }
      progress.value = t('components.shareForgetModal.leaving', {
        name: item.wallet.name,
      })
      await deleteWallet(walletId, item.held)
      done.left.push(walletId)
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

        <UAlert
          v-if="incomplete.length"
          color="warning"
          variant="subtle"
          icon="material-symbols:warning-outline-rounded"
          :description="
            $t(
              'general.walletIncomplete',
              { names: quotedList(incomplete) },
              incomplete.length,
            )
          "
        />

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
              {{
                incomplete.length ? $t('general.anyway') : $t('general.forget')
              }}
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
