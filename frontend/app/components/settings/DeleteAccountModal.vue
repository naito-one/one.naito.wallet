<script setup lang="ts">
import { buildStore } from '~/lib/store'
import { subscription } from '~/lib/subscription'
import { logout, session } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const deleteAccount = useDeleteAccount()
const failed = useErrorToast()
const localePath = useLocalePath()
const busy = ref(false)
const switchingOffline = ref(false)

function onSwitchOffline() {
  open.value = false
  switchingOffline.value = true
}
const exporting = ref(false)
/**
 * Names of the wallets the last export couldn't complete. Null before the user exported
 */
const incomplete = ref<string[] | null>(null)
const incompleteNames = computed(() =>
  incomplete.value?.map((name) => `"${name}"`).join(', '),
)
const username = ref('')

useModalHistory(open, () => !busy.value && !exporting.value)

watch(open, (value) => {
  if (!value) {
    username.value = ''
    incomplete.value = null
  }
})

/**
 * Delete the account on the server, then log out, which clears this device
 */
async function onDelete() {
  if (busy.value || username.value !== session.value?.username) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    await deleteAccount()
    await logout()
    open.value = false
    await navigateTo(localePath('/login'))
  } catch (e) {
    failed(t('general.accountDeletion.failed'), e)
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <UModal
    v-model:open="open"
    :dismissible="!busy"
    :close="!busy"
    :title="$t('components.settingsDeleteAccountModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <SubscriptionOfflineAlert
          v-if="!buildStore"
          :description="$t('components.settingsDeleteAccountModal.offline')"
          :disabled="busy || exporting"
          class="mb-3"
          @switch="onSwitchOffline"
        />
        <ul class="list-disc ps-5">
          <li>{{ $t('components.settingsDeleteAccountModal.permanent') }}</li>
          <li>{{ $t('general.accountDeletion.shared') }}</li>
          <li>{{ $t('general.accountDeletion.paidTime') }}</li>
          <li
            v-if="
              subscription?.store === 'apple' && subscription.renews !== false
            "
          >
            {{ $t('general.accountDeletion.appleSubscription') }}
          </li>
        </ul>
        <i18n-t
          scope="global"
          keypath="components.settingsDeleteAccountModal.backup"
          tag="p"
        >
          <template v-slot:portability>
            <NaitoOneLink
              page="leaving"
              :tooltip="
                $t('components.settingsDeleteAccountModal.portabilityTooltip')
              "
              >{{
                $t('components.settingsDeleteAccountModal.portability')
              }}</NaitoOneLink
            >
          </template>
        </i18n-t>

        <WalletExportAll
          v-model:exporting="exporting"
          v-model:incomplete="incomplete"
          :label="$t('components.settingsDeleteAccountModal.export')"
          :disabled="busy"
          block
          variant="soft"
          color="secondary"
          class="mt-6"
        />
        <UAlert
          v-if="incomplete && incomplete.length > 0"
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="
            $t('components.settingsDeleteAccountModal.incomplete', {
              names: incompleteNames,
            })
          "
        />
        <UFormField
          :label="
            $t('general.accountDeletion.confirmUsername', {
              username: session?.username,
            })
          "
          class="mt-6"
        >
          <UInput
            v-model="username"
            autocomplete="off"
            :disabled="busy"
            class="w-full"
          />
        </UFormField>
        <div class="xs:flex-row mt-3 flex flex-col gap-2">
          <UButton
            color="neutral"
            block
            variant="soft"
            :disabled="busy"
            @click="open = false"
          >
            {{ $t('general.cancel') }}
          </UButton>
          <UButton
            color="error"
            block
            icon="material-symbols:delete-outline-rounded"
            :loading="busy"
            :disabled="exporting || username !== session?.username"
            @click="onDelete"
          >
            {{ $t('components.settingsDeleteAccountModal.delete') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
  <SubscriptionOfflineModal v-model:open="switchingOffline" />
</template>
