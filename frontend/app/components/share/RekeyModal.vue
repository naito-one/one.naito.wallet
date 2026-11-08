<script setup lang="ts">
import type * as schema from '~/db/schema'
import { issuedFor, session } from '~/lib/session'
import { unpaid } from '~/lib/subscription'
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
/**
 * The peer whose new keys the user just verified
 */
const peer = defineModel<schema.KnownUser | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()
const { $sync } = useNuxtApp()

// a grant issued for the peer's old keys opens with their old password, so the wallet gets a new key, with the peer kept (docs/security-whitepaper.md, Section 5.4)
const { taken, shared, keep, checks, rotate } = useSharedRotation({
  peer,
  items: () => props.items,
  loading: () => props.loading,
  peers: () => props.peers,
  rotates: (grant, verified) =>
    grant.userId === verified.userId && !issuedFor(grant, verified),
  kept: () => true,
})

// we only open with a wallet to rotate
const open = computed({
  get: () => peer.value !== null && shared.value.length > 0,
  set: (value: boolean) => {
    if (!value) {
      peer.value = null
    }
  },
})

watch(taken, (items) => {
  if (items && shared.value.length === 0) {
    peer.value = null
  }
})

const busy = ref(false)
useModalHistory(open, () => !busy.value)
const progress = ref('')

/**
 * Reason the user can't rotate the wallets yet. Empty if they can
 */
const blocked = computed(() => {
  if (!session.value?.trusted) {
    return t('components.shareRekeyModal.blockedUntrusted')
  }
  if (unpaid.value) {
    return t('errors.paymentRequired')
  }
  if (!$sync.status.online) {
    return t('components.shareRekeyModal.blockedOffline')
  }
  if (shared.value.some(({ item }) => !canModify(item))) {
    return t('components.shareRekeyModal.blockedUnavailable')
  }
  return ''
})

/**
 * Rotate the wallets shared with the peer's old keys, for the users the owner kept checked
 *
 * On failure the modal stays open, and confirming again continues where it stopped
 */
async function onConfirm() {
  if (busy.value || !peer.value || blocked.value) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    await rotate((item, i) => {
      progress.value = t('components.shareRekeyModal.rotating', {
        name: item.wallet.name,
        current: i + 1,
        total: shared.value.length,
      })
    })
    peer.value = null
  } catch (e) {
    failed(t('components.shareRekeyModal.failed'), e)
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
    :title="
      $t('components.shareRekeyModal.title', { nickname: peer?.nickname })
    "
  >
    <template #body>
      <div v-if="peer" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.shareRekeyModal.intro', {
              nickname: peer.nickname,
            })
          }}
        </p>
        <!-- list everyone keeping access, so the user can spot a replayed known user -->
        <i18n-t keypath="components.shareRekeyModal.verify" tag="p">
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
          <WalletKeepAccess
            v-model:keep="keep"
            :issued="issued"
            :checks="checks"
            :disabled="busy"
          />
        </div>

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
            :text="$t('components.shareRekeyModal.confirmTooltip')"
          >
            <UButton
              block
              :loading="busy"
              :disabled="Boolean(blocked)"
              @click="onConfirm"
            >
              {{ $t('general.confirm') }}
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
              $t('components.shareRekeyModal.pending', {
                count: $sync.status.pending,
              })
            }}
          </p>
        </template>
      </div>
    </template>
  </UModal>
</template>
