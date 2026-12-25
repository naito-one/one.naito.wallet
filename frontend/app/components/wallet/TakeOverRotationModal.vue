<script setup lang="ts">
import type { KnownUser, WalletGrant } from '~/db/schema'
import type { WalletItem } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{
  /**
   * Latest entry of each verified peer
   */
  peers: KnownUser[]
}>()
const item = defineModel<WalletItem | null>({ required: true })

const { t } = useI18n()
const failed = useErrorToast()
const { $rotation } = useNuxtApp()

const open = useTargetModal(item)
useModalHistory(open)

/**
 * Issued grants, frozen when the modal opens, so we act on what the owner saw
 *
 * We drop grants of forgotten users. We can't verify their keys anymore, so we would have to trust the server
 */
const issued = ref<{ grant: WalletGrant; peer: KnownUser }[]>([])

/**
 * Whether each issued grant keeps access, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

const understood = ref(false)

watch(item, (target) => {
  for (const key of Object.keys(keep)) {
    delete keep[key]
  }
  understood.value = false
  issued.value = (target?.issued ?? []).flatMap((grant) => {
    const peer = props.peers.find((p) => p.userId === grant.userId)
    return peer ? [{ grant, peer }] : []
  })
  for (const { grant } of issued.value) {
    keep[grant.id] = true
  }
})

const checks = usePeerChecks(computed(() => issued.value.map((i) => i.peer)))

const busy = ref(false)

/**
 * Start the rotation over from this device's copy, for the users the owner kept checked (docs/security-whitepaper.md, Section 8.3)
 */
async function onConfirm() {
  const target = item.value
  if (busy.value || !target || !understood.value) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    const kept = issued.value
      .filter(({ grant }) => keep[grant.id])
      .map(({ grant: { id, userId, accessLevel } }) => ({
        id,
        userId,
        accessLevel,
      }))
    item.value = null
    await $rotation.takeOver(target.wallet.id, kept)
  } catch (e) {
    failed(t('components.walletTakeOverRotationModal.failed'), e)
    // the stored takeover is retried in the background
    void $rotation.resume()
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.walletTakeOverRotationModal.title')"
  >
    <template #body>
      <div v-if="item" class="flex flex-col gap-3">
        <p>
          {{
            $t('components.walletTakeOverRotationModal.intro', {
              name: item.wallet.name,
            })
          }}
        </p>
        <i18n-t
          scope="global"
          keypath="general.takeOverWarning"
          tag="p"
          class="font-semibold"
        >
          <template v-slot:more>
            <NaitoOneLink
              page="keyRotations"
              :tooltip="$t('general.keyRotationsTooltip')"
              >{{ $t('general.learnMore') }}</NaitoOneLink
            >
          </template>
        </i18n-t>
        <!-- we list everyone who keeps access, because the server could swap a peer for an old known-users entry whose keys it knows -->
        <template v-if="issued.length > 0">
          <i18n-t
            scope="global"
            keypath="components.walletTakeOverRotationModal.verify"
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
          <WalletKeepAccess
            v-model:keep="keep"
            :issued="issued"
            :checks="checks"
            :disabled="busy"
          />
        </template>
        <p>{{ $t('general.rotationDuration') }}</p>
        <UCheckbox
          v-model="understood"
          size="xl"
          class="mt-2"
          :label="$t('general.takeOverUnderstand')"
        />
        <div class="mt-3 flex gap-2">
          <UButton color="neutral" block variant="subtle" @click="item = null">
            {{ $t('general.cancel') }}
          </UButton>
          <UTooltip
            arrow
            :text="$t('components.walletTakeOverRotationModal.takeOverTooltip')"
          >
            <UButton
              color="error"
              block
              :loading="busy"
              :disabled="!understood"
              @click="onConfirm"
            >
              {{ $t('components.walletTakeOverRotationModal.takeOver') }}
            </UButton>
          </UTooltip>
        </div>
        <PendingUploads v-if="busy" />
      </div>
    </template>
  </UModal>
</template>
