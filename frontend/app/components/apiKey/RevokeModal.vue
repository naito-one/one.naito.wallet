<script setup lang="ts">
import type * as schema from '~/db/schema'
import { deleteApiKey, type ApiKey } from '~/lib/apiKeys'
import { session } from '~/lib/session'
import { unpaid } from '~/lib/subscription'
import { canModify, type WalletItem } from '~/lib/walletItem'
import type { SharedWallet } from '~/composables/useSharedRotation'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  /**
   * Undefined until loaded
   */
  items: WalletItem[] | undefined
  /**
   * Whether the wallets and grants are still syncing, so the lists may be incomplete
   */
  loading: boolean
  peers: schema.KnownUser[]
  /**
   * Whether the user is turning API access off, which revokes every key
   */
  all?: boolean
}>()
/**
 * The keys to revoke, null while the modal is closed
 */
const keys = defineModel<ApiKey[] | null>({ required: true })

const emit = defineEmits<{
  revoked: []
}>()

const { t } = useI18n()
const failed = useErrorToast()
const { $sync, $rotation } = useNuxtApp()

const open = useTargetModal(keys)
const busy = ref(false)
useModalHistory(open, () => !busy.value)
const progress = ref('')

/**
 * Wallets the keys still reach, by whether the user owns them, frozen once synced, so we act on what the user saw. Each owned wallet comes with the grants we issued on it and the known-users entry of each grantee, leaving out grants of forgotten users, because we can't verify their keys anymore
 */
const reached = ref<{
  owned: SharedWallet[]
  shared: WalletItem[]
} | null>(null)

/**
 * Whether each grant on an owned wallet keeps access through the rotation, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

/**
 * Wallets already rotated and keys already deleted, so a retry continues where it failed
 */
const rotated = ref<string[]>([])
const deleted = ref<string[]>([])

function take() {
  if (reached.value || !keys.value || !props.items || props.loading) {
    return
  }
  const ids = new Set(
    keys.value.flatMap((key) =>
      key.wallets.filter((w) => !w.lost).map((w) => w.walletId),
    ),
  )
  const items = props.items.filter((item) => ids.has(item.wallet.id))
  reached.value = {
    owned: items
      .filter((item) => item.owner)
      .map((item) => ({
        item,
        issued: item.issued.flatMap((grant) => {
          const peer = props.peers.find((p) => p.userId === grant.userId)
          return peer ? [{ grant, peer }] : []
        }),
      })),
    shared: items.filter((item) => !item.owner),
  }
  for (const { issued } of reached.value.owned) {
    for (const { grant } of issued) {
      keep[grant.id] = true
    }
  }
}

watch(keys, () => {
  for (const id of Object.keys(keep)) {
    delete keep[id]
  }
  rotated.value = []
  deleted.value = []
  reached.value = null
  take()
})
// a modal opened while syncing takes the lists once the sync caught up
watch(() => Boolean(props.items) && !props.loading, take)

const checks = usePeerChecks(
  computed(() => [
    ...new Map(
      (reached.value?.owned ?? []).flatMap(({ issued }) =>
        issued.map(({ peer }) => [peer.id, peer] as const),
      ),
    ).values(),
  ]),
)

/**
 * Owned wallets shared with someone, whose access the user confirms
 */
const withOthers = computed(() =>
  (reached.value?.owned ?? []).filter(({ issued }) => issued.length),
)

/**
 * Reason the user can't revoke the keys yet. Empty if they can
 *
 * Revoking rotates the owned wallets the keys reached, so it has the same requirements as a rotation. Without paid time the user can still delete the keys, without the rotation
 */
const blocked = computed(() => {
  if (!reached.value) {
    return t('components.apiKeyRevokeModal.blockedSyncing')
  }
  if (reached.value.owned.length === 0 || unpaid.value) {
    return ''
  }
  if (!session.value?.trusted) {
    return t('components.apiKeyRevokeModal.blockedUntrusted')
  }
  if (!$sync.status.online) {
    return t('components.apiKeyRevokeModal.blockedOffline')
  }
  if (reached.value.owned.some(({ item }) => !canModify(item))) {
    return t('components.apiKeyRevokeModal.blockedUnavailable')
  }
  return ''
})

/**
 * Rotate the owned wallets the keys reached, for the grants the user kept checked, then delete the keys (docs/security-whitepaper.md, Section 8.4)
 *
 * On failure the modal stays open, and confirming again continues where it stopped
 */
async function onConfirm() {
  const revoked = keys.value
  const wallets = reached.value
  if (busy.value || !revoked || !wallets || blocked.value) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    if (!unpaid.value) {
      for (const [i, { item, issued }] of wallets.owned.entries()) {
        const walletId = item.wallet.id
        if (rotated.value.includes(walletId)) {
          continue
        }
        progress.value = t('components.apiKeyRevokeModal.rotating', {
          name: item.wallet.name,
          current: i + 1,
          total: wallets.owned.length,
        })
        // the users and access levels the user saw, even if the grants changed since
        const kept = issued
          .filter(({ grant }) => keep[grant.id])
          .map(({ grant: { id, userId, accessLevel } }) => ({
            id,
            userId,
            accessLevel,
          }))
        await $rotation.rotate(walletId, kept)
        rotated.value.push(walletId)
      }
    }
    progress.value = t('components.apiKeyRevokeModal.deleting')
    for (const { id } of revoked) {
      if (!deleted.value.includes(id)) {
        await deleteApiKey(id)
        deleted.value.push(id)
      }
    }
    keys.value = null
    emit('revoked')
  } catch (e) {
    failed(t('components.apiKeyRevokeModal.failed'), e)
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
      all
        ? $t('components.apiKeyRevokeModal.allTitle')
        : $t('components.apiKeyRevokeModal.title')
    "
  >
    <template #body>
      <div v-if="keys" class="flex flex-col gap-3">
        <p>
          {{
            all
              ? $t('components.apiKeyRevokeModal.allWarning')
              : $t('components.apiKeyRevokeModal.warning')
          }}
        </p>
        <template v-if="reached?.owned.length">
          <p v-if="unpaid" class="text-warning">
            {{ $t('components.apiKeyRevokeModal.unpaid') }}
          </p>
          <template v-else>
            <p>{{ $t('components.apiKeyRevokeModal.rotates') }}</p>
            <ul class="list-disc ps-6">
              <li v-for="{ item } of reached.owned" :key="item.wallet.id">
                {{ item.wallet.name }}
              </li>
            </ul>
            <!-- list everyone keeping access, so the user can spot a replayed known user -->
            <i18n-t
              scope="global"
              v-if="withOthers.length"
              keypath="components.walletAccessModal.verify"
              tag="p"
            >
              <template v-slot:more>
                <NaitoOneLink
                  page="knownUsers"
                  :tooltip="$t('general.knownUsersTooltip')"
                  >{{ $t('general.learnMore') }}</NaitoOneLink
                >
              </template>
            </i18n-t>
            <div v-for="{ item, issued } of withOthers" :key="item.wallet.id">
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
            <p>{{ $t('general.rotationDuration') }}</p>
          </template>
        </template>
        <template v-if="reached?.shared.length">
          <p>{{ $t('components.apiKeyRevokeModal.shared') }}</p>
          <ul class="list-disc ps-6">
            <li v-for="item of reached.shared" :key="item.wallet.id">
              {{ item.wallet.name }}
            </li>
          </ul>
        </template>

        <p v-if="blocked" class="text-warning">{{ blocked }}</p>

        <div v-if="!progress" class="mt-3 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="subtle"
            :disabled="busy"
            @click="keys = null"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            color="error"
            block
            :loading="busy"
            :disabled="Boolean(blocked)"
            @click="onConfirm"
          >
            {{
              all
                ? $t('components.apiKeyRevokeModal.allRevoke')
                : $t('components.apiKeyRevokeModal.revoke')
            }}
          </UButton>
        </div>
        <template v-else>
          <div
            class="stripes stripes-scroll bg-good mt-3 flex h-9 w-full items-center justify-center rounded-md"
          >
            <span class="z-10 text-center"> {{ progress }} </span>
          </div>
          <PendingUploads />
        </template>
      </div>
    </template>
  </UModal>
</template>
