<script setup lang="ts">
import type * as schema from '~/db/schema'
import type { AccessTarget } from '~/lib/walletItem'
import { runAfterRedraw } from '~/utils'

const props = defineProps<{ peers: schema.KnownUser[] }>()
/**
 * The wallet whose key we rotate, and either the grant the owner revokes, the peer they share it with again, or neither when they only change the key, such as after an API key leaked
 */
const target = defineModel<AccessTarget | null>({ required: true })
const emit = defineEmits<{ confirmed: [] }>()

const { t } = useI18n()
const failed = useErrorToast()
const { $rotation } = useNuxtApp()

const open = useTargetModal(target)
useModalHistory(open)

/**
 * Grants we issued on the wallet, with the known-users entry of each grantee, frozen when the modal opens, so we act on what the owner saw
 *
 * Leaves out the grant of the peer we share with again. The rotation issues it again under the new key. Also leaves out grants of forgotten users, because we can't verify their keys anymore
 */
const issued = ref<{ grant: schema.WalletGrant; peer: schema.KnownUser }[]>([])

/**
 * Whether each grant is kept, by grant id
 */
const keep = reactive<Record<string, boolean>>({})

watch(target, (opened) => {
  for (const key of Object.keys(keep)) {
    delete keep[key]
  }
  issued.value =
    opened?.item.issued.flatMap((grant) => {
      const holder = peer(grant.userId)
      return holder && grant.userId !== opened.sharing?.userId
        ? [{ grant, peer: holder }]
        : []
    }) ?? []
  for (const { grant } of issued.value) {
    keep[grant.id] = grant.id !== opened?.revoking?.id
  }
  if (opened?.sharing) {
    keep[opened.sharing.id] = true
  }
})

/**
 * Everyone listed in the modal: the peer we share with again first, then the grants we issued
 */
const rows = computed(() => {
  const sharing = target.value?.sharing
  const holder = sharing && peer(sharing.userId)
  return [
    ...(sharing && holder ? [{ grant: sharing, peer: holder }] : []),
    ...issued.value,
  ]
})

const checks = usePeerChecks(computed(() => rows.value.map((row) => row.peer)))

const revoked = computed(() =>
  issued.value.filter(({ grant }) => !keep[grant.id]),
)

// revoking the only person with access keeps nobody, so there is no one to check
const alone = computed(
  () => Boolean(target.value?.revoking) && issued.value.length === 1,
)

const busy = ref(false)

function peer(userId: string) {
  return props.peers.find((p) => p.userId === userId)
}

function nickname(userId: string) {
  return peer(userId)?.nickname ?? userId
}

function title(opened: AccessTarget) {
  if (opened.sharing) {
    return t('components.walletAccessModal.titleShare', {
      nickname: nickname(opened.sharing.userId),
    })
  }
  if (opened.revoking) {
    return t('components.walletAccessModal.titleRevoke')
  }
  return t('components.walletAccessModal.rotate')
}

function failedTitle(opened: AccessTarget) {
  if (opened.sharing) {
    return t('components.walletAccessModal.failedShare')
  }
  if (opened.revoking) {
    return t('components.walletAccessModal.failedRevoke')
  }
  return t('components.walletAccessModal.failedRotate')
}

/**
 * Rotate the wallet's key for the checked grants and the peer we share with again, dropping the unchecked ones (docs/security-whitepaper.md, Section 8.3)
 *
 * The rotation is stored before any grant is written, so the peer only ever gets the new key
 */
async function onConfirm() {
  const opened = target.value
  if (busy.value || !opened || (opened.revoking && !revoked.value.length)) {
    return
  }
  busy.value = true
  // make sure we draw the confirm button as loading before we start doing the work
  await runAfterRedraw()
  try {
    // the users and access levels the owner saw, even if the grants changed since
    const kept = [
      ...issued.value
        .filter(({ grant }) => keep[grant.id])
        .map(({ grant }) => grant),
      ...(opened.sharing ? [opened.sharing] : []),
    ].map(({ id, userId, accessLevel }) => ({ id, userId, accessLevel }))
    target.value = null
    emit('confirmed')
    await $rotation.rotate(opened.item.wallet.id, kept)
  } catch (e) {
    failed(failedTitle(opened), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <!-- list everyone keeping access, so the owner can spot a replayed known user -->
  <UModal v-model:open="open" :title="target ? title(target) : ''">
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
        <p v-else-if="alone">
          {{
            $t('components.walletAccessModal.revokingOne', {
              name: target.item.wallet.name,
              nickname: nickname(target.revoking!.userId),
            })
          }}
        </p>
        <p v-else-if="target.revoking">
          {{
            $t('components.walletAccessModal.revoking', {
              name: target.item.wallet.name,
            })
          }}
        </p>
        <p v-else>
          {{
            $t('components.walletAccessModal.rotating', {
              name: target.item.wallet.name,
            })
          }}
        </p>
        <i18n-t
          scope="global"
          v-if="!alone && rows.length"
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
        <WalletKeepAccess
          v-if="!alone && rows.length"
          v-model:keep="keep"
          :issued="rows"
          :checks="checks"
          :disabled="busy"
          :locked="target.sharing?.userId"
        />
        <p>{{ $t('general.rotationDuration') }}</p>
        <div class="mt-3 flex gap-2">
          <UButton
            color="neutral"
            block
            variant="subtle"
            @click="target = null"
          >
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
            v-else-if="target.revoking"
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
          <UTooltip
            v-else
            arrow
            :text="$t('components.walletAccessModal.rotateTooltip')"
          >
            <UButton block :loading="busy" @click="onConfirm">
              {{ $t('components.walletAccessModal.rotate') }}
            </UButton>
          </UTooltip>
        </div>
        <PendingUploads v-if="busy" />
      </div>
    </template>
  </UModal>
</template>
