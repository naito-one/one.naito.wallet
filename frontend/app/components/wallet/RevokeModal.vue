<script setup lang="ts">
import type * as schema from '~/db/schema'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
const target = defineModel<{
  item: WalletItem
  grant: schema.WalletGrant
} | null>({ required: true })
const emit = defineEmits<{ revoked: [] }>()

const { t, localeProperties } = useI18n()
const failed = useErrorToast()
const accessLevelLabel = useAccessLevelLabel()
const { $rotation } = useNuxtApp()

const open = useTargetModal(target)
useModalHistory(open)

/**
 * Issued grants, frozen when the modal opens, so we act on what the owner saw
 */
const issued = ref<schema.WalletGrant[]>([])

/**
 * Whether each issued grant is kept, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

watch(target, (revoking) => {
  for (const key of Object.keys(keep)) {
    delete keep[key]
  }
  issued.value = revoking?.item.issued ?? []
  for (const grant of issued.value) {
    keep[grant.id] = grant.id !== revoking?.grant.id
  }
})

const revoked = computed(() => issued.value.filter((g) => !keep[g.id]))

const busy = ref(false)

function peer(userId: string) {
  return props.peers.find((p) => p.userId === userId)
}

function verifiedAt(userId: string) {
  const verified = peer(userId)?.verifiedAt
  return verified
    ? verified.toLocaleString(localeProperties.value.language)
    : t('components.walletRevokeModal.unknown')
}

/**
 * Drop the unchecked grants and rotate the wallet's key for the checked ones (docs/security-whitepaper.md, Section 8.3)
 */
async function onConfirm() {
  const revoking = target.value
  if (busy.value || !revoking || revoked.value.length === 0) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // the users and access levels the owner saw, even if the grants changed since
    const kept = issued.value
      .filter((g) => keep[g.id])
      .map(({ id, userId, accessLevel }) => ({ id, userId, accessLevel }))
    target.value = null
    emit('revoked')
    await $rotation.rotate(revoking.item.wallet.id, kept)
  } catch (e) {
    failed(t('components.walletRevokeModal.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <!-- list everyone keeping access, so the owner can spot a replayed known user -->
  <UModal v-model:open="open" :title="$t('components.walletRevokeModal.title')">
    <template #body>
      <div v-if="target" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.walletRevokeModal.warning', {
              name: target.item.wallet.name,
            })
          }}
        </p>
        <p>{{ $t('components.walletRevokeModal.verify') }}</p>
        <ul class="flex flex-col gap-2">
          <li v-for="grant of issued" :key="grant.id">
            <UCheckbox v-model="keep[grant.id]" size="xl">
              <template #label>
                {{ peer(grant.userId)?.nickname ?? grant.userId }},
                {{ accessLevelLabel(grant) }}
              </template>
              <template #description>
                {{
                  $t('components.walletRevokeModal.verified', {
                    version:
                      peer(grant.userId)?.version ??
                      $t('components.walletRevokeModal.unknown'),
                    verifiedAt: verifiedAt(grant.userId),
                  })
                }}
              </template>
            </UCheckbox>
          </li>
        </ul>
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="soft" @click="target = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.walletRevokeModal.revokeTooltip')"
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
