<script setup lang="ts">
import type * as schema from '~/db/schema'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
/**
 * The wallet whose key we rotate, and either the grant the owner revokes or the peer they share it with again
 */
const target = defineModel<
  | ({ item: WalletItem } & (
      | { revoking: schema.WalletGrant; sharing?: never }
      | { sharing: schema.KeptGrant; revoking?: never }
    ))
  | null
>({ required: true })
const emit = defineEmits<{ confirmed: [] }>()

const { t, localeProperties } = useI18n()
const failed = useErrorToast()
const accessLevelLabel = useAccessLevelLabel()
const { $rotation } = useNuxtApp()

const open = useTargetModal(target)
useModalHistory(open)

/**
 * Grants we issued on the wallet, frozen when the modal opens, so we act on what the owner saw
 *
 * Leaves out the grant of the peer we share with again. The rotation issues it again under the new key
 */
const issued = ref<schema.WalletGrant[]>([])

/**
 * Whether each issued grant is kept, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

watch(target, (opened) => {
  for (const key of Object.keys(keep)) {
    delete keep[key]
  }
  issued.value =
    opened?.item.issued.filter((g) => g.userId !== opened.sharing?.userId) ?? []
  for (const grant of issued.value) {
    keep[grant.id] = grant.id !== opened?.revoking?.id
  }
})

const revoked = computed(() => issued.value.filter((g) => !keep[g.id]))

const busy = ref(false)

function peer(userId: string) {
  return props.peers.find((p) => p.userId === userId)
}

function nickname(userId: string) {
  return peer(userId)?.nickname ?? userId
}

function verified(userId: string) {
  const known = peer(userId)
  return t('components.walletAccessModal.verified', {
    version: known?.version ?? t('general.unknown'),
    verifiedAt: known
      ? known.verifiedAt.toLocaleString(localeProperties.value.language)
      : t('general.unknown'),
  })
}

/**
 * Rotate the wallet's key for the checked grants and the peer we share with again, dropping the unchecked ones (docs/security-whitepaper.md, Section 8.3)
 *
 * The rotation is stored before any grant is written, so the peer only ever gets the new key
 */
async function onConfirm() {
  const opened = target.value
  if (busy.value || !opened || (!opened.sharing && !revoked.value.length)) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // the users and access levels the owner saw, even if the grants changed since
    const kept = [
      ...issued.value.filter((g) => keep[g.id]),
      ...(opened.sharing ? [opened.sharing] : []),
    ].map(({ id, userId, accessLevel }) => ({ id, userId, accessLevel }))
    target.value = null
    emit('confirmed')
    await $rotation.rotate(opened.item.wallet.id, kept)
  } catch (e) {
    failed(
      opened.sharing
        ? t('components.walletAccessModal.failedShare')
        : t('components.walletAccessModal.failedRevoke'),
      e,
    )
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <!-- list everyone keeping access, so the owner can spot a replayed known user -->
  <UModal
    v-model:open="open"
    :title="
      target?.sharing
        ? $t('components.walletAccessModal.titleShare', {
            nickname: nickname(target.sharing.userId),
          })
        : $t('components.walletAccessModal.titleRevoke')
    "
  >
    <template #body>
      <div v-if="target" class="flex flex-col gap-3">
        <p v-if="target.sharing">
          {{
            $t('components.walletAccessModal.sharing', {
              name: target.item.wallet.name,
              nickname: nickname(target.sharing.userId),
            })
          }}
        </p>
        <p v-else>
          {{
            $t('components.walletAccessModal.revoking', {
              name: target.item.wallet.name,
            })
          }}
        </p>
        <i18n-t keypath="components.walletAccessModal.verify" tag="p">
          <template v-slot:more>
            <NaitoOneLink
              page="knownUsers"
              :tooltip="$t('general.knownUsersTooltip')"
              >{{ $t('general.learnMore') }}</NaitoOneLink
            >
          </template>
        </i18n-t>
        <ul class="flex flex-col gap-2">
          <li v-if="target.sharing">
            <UCheckbox
              :model-value="true"
              disabled
              size="xl"
              :label="`${nickname(target.sharing.userId)}, ${accessLevelLabel(target.sharing)}`"
              :description="verified(target.sharing.userId)"
            />
          </li>
          <li v-for="grant of issued" :key="grant.id">
            <UCheckbox
              v-model="keep[grant.id]"
              size="xl"
              :label="`${nickname(grant.userId)}, ${accessLevelLabel(grant)}`"
              :description="verified(grant.userId)"
            />
          </li>
        </ul>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="target = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            v-if="target.sharing"
            arrow
            :text="$t('components.walletAccessModal.shareTooltip')"
          >
            <UButton block :loading="busy" @click="onConfirm">
              {{ $t('general.share') }}
            </UButton>
          </UTooltip>
          <UTooltip
            v-else
            arrow
            :text="$t('components.walletAccessModal.revokeTooltip')"
          >
            <UButton
              color="error"
              block
              :loading="busy"
              :disabled="!revoked.length"
              @click="onConfirm"
            >
              {{ $t('general.revoke') }}
            </UButton>
          </UTooltip>
        </div>
      </div>
    </template>
  </UModal>
</template>
