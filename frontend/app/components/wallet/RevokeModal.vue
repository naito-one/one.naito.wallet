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

/**
 * The grants as they stood when the modal opened, so confirming acts on the list the owner was shown rather than on one a sync changed under them
 */
const issued = ref<schema.WalletGrant[]>([])

/**
 * Whether each issued grant survives the revocation, by grant id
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
 * Rotate the wallet's key for the grants the owner kept checked, which drops the others first, so what the revoked read from now on is sealed under a key they don't hold (docs/security-whitepaper.md, Section 8.3)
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
    // the users and access levels the owner was shown, whatever the grants say by the time the rotation rewraps them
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
  <!-- the whole list is shown rather than the single revoked user, since this is where the server could replay an old known user, whose keys it knows, as the latest version of a peer who keeps access -->
  <UModal v-model:open="open" :title="$t('components.walletRevokeModal.title')">
    <template #body>
      <div v-if="target" class="flex flex-col gap-4">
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
