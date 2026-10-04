<script setup lang="ts">
import { eq } from 'drizzle-orm'
import { db } from '~/db/database'
import * as schema from '~/db/schema'
import { session } from '~/lib/session'
import { deleteWallet } from '~/lib/wallet'
import { canModify, type WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  items: WalletItem[]
  peers: schema.KnownUser[]
  /**
   * Whether the wallets and grants are still catching up, so the lists below may be missing a wallet
   */
  loading: boolean
}>()
const peer = defineModel<schema.KnownUser | null>({ required: true })

const { t } = useI18n()
const accessLevelLabel = useAccessLevelLabel()
const failed = useErrorToast()
const { $sync, $rotation } = useNuxtApp()

const open = useTargetModal(peer)

/**
 * A wallet the current user owns and shared with the forgotten peer, with every grant they issued on it
 */
interface Shared {
  item: WalletItem
  issued: { grant: schema.WalletGrant; peer: schema.KnownUser }[]
}

/**
 * The wallets the user shared with the forgotten peer, as they stood when the modal opened, so confirming acts on the lists the user was shown rather than on ones a sync changed under them
 */
const shared = ref<Shared[]>([])
/**
 * The wallets the forgotten peer shared with the user, as they stood when the modal opened
 */
const received = ref<WalletItem[]>([])

/**
 * Every peer the shared wallets list, once each, since one peer can hold a grant on several wallets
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
 * Whether each grant issued on a shared wallet survives the rotation, by grant id. The forgotten peer's is always false
 */
const keep = reactive<Record<string, boolean>>({})
/**
 * Whether each wallet the forgotten peer shared is left, by wallet id
 */
const leave = reactive<Record<string, boolean>>({})

/**
 * The wallets already rotated and already left, so retrying after a failure carries on rather than rotating one twice
 */
const done = reactive({ rotated: [] as string[], left: [] as string[] })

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
      // a grant held by someone the user forgot earlier is left out, so the rotation drops it. we have no keys left to verify them with, so it could only be reissued to whoever the server says they are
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
 * Why the user can't forget the peer right now, or an empty string when they can
 *
 * Every wallet shared with them is rotated before they are forgotten, so forgetting needs what a rotation needs. A peer we shared nothing with is forgotten whatever the state of the wallets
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
 * Give every wallet shared with the forgotten peer a new key, leave the wallets they shared that the user checked, and only then forget them, so their keys open nothing we write from now on (docs/security-whitepaper.md, Section 8.3)
 *
 * A step that fails leaves the modal open on the same lists, with what already succeeded recorded, so confirming again carries on from there and the peer stays a known user until every step went through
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
      // the users and access levels the user was shown, whatever the grants say by the time the rotation rewraps them
      const kept = issued
        .filter(({ grant }) => keep[grant.id])
        .map(({ grant: { id, userId, accessLevel } }) => ({
          id,
          userId,
          accessLevel,
        }))
      // a rotation this device started in a session that ended holds the flag under that session, and only taking it over moves it on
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
          <!-- everyone who keeps access is listed, since a rotation rewraps their grants, which is where the server could replay an old known user, whose keys it knows, as the latest version of a peer -->
          <i18n-t keypath="components.shareForgetModal.verify" tag="p">
            <template v-slot:more>
              <UTooltip
                arrow
                :text="$t('components.shareForgetModal.moreTooltip')"
              >
                <ULink
                  class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                  ><UIcon name="material-symbols:open-in-new-rounded" />
                  {{ $t('components.shareForgetModal.more') }}</ULink
                >
              </UTooltip>
            </template>
          </i18n-t>
          <div v-for="{ item, issued } of shared" :key="item.wallet.id">
            <h3 class="mb-2 font-semibold">
              {{
                $t('components.shareForgetModal.wallet', {
                  name: item.wallet.name,
                })
              }}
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
