<script setup lang="ts">
import { subscription } from '~/lib/subscription'
import { deleteAndSwitchToOffline, session } from '~/lib/session'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const failed = useErrorToast()
const localePath = useLocalePath()
const deleteAccount = useDeleteAccount()
const { completeWallet } = useWalletCompletion()
// unopened wallets are filtered out, so their placeholder name is never shown
const { items, keptOffline } = useWalletItems('')

const busy = ref(false)
const username = ref('')
/**
 * Names of the wallets this device couldn't download in full. Null until we tried
 */
const incomplete = ref<string[] | null>(null)
const incompleteNames = computed(() =>
  incomplete.value?.map((name) => `"${name}"`).join(', '),
)

useModalHistory(open, () => !busy.value)

watch(open, (value) => {
  if (!value) {
    incomplete.value = null
    username.value = ''
  }
})

/**
 * Download every wallet, delete the account, then keep the wallets on this device
 *
 * When some wallets can't be downloaded in full, we stop and name them. Pressing again switches with what this device holds
 */
async function onSwitch() {
  if (busy.value || username.value !== session.value?.username) {
    return
  }
  busy.value = true
  await runAfterRedraw()
  try {
    if (incomplete.value === null) {
      const missing: string[] = []
      for (const item of items.value?.filter((i) => !i.unopened) ?? []) {
        if (
          !keptOffline.value.has(item.wallet.id) &&
          !(await completeWallet(item))
        ) {
          missing.push(item.wallet.name)
        }
      }
      incomplete.value = missing
      if (missing.length > 0) {
        return
      }
    }
    await deleteAndSwitchToOffline(deleteAccount)
    open.value = false
    await navigateTo(localePath('/'))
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
    :title="$t('components.subscriptionOfflineModal.title')"
  >
    <template #body>
      <div class="flex flex-col gap-3">
        <ul class="list-disc ps-5">
          <li>{{ $t('components.subscriptionOfflineModal.kept') }}</li>
          <li>{{ $t('components.subscriptionOfflineModal.account') }}</li>
          <li>{{ $t('general.accountDeletion.shared') }}</li>
          <li>{{ $t('general.accountDeletion.paidTime') }}</li>
          <li v-if="subscription?.store === 'apple'">
            {{ $t('general.accountDeletion.appleSubscription') }}
          </li>
        </ul>
        <UAlert
          v-if="incomplete && incomplete.length > 0"
          color="warning"
          variant="soft"
          icon="material-symbols:warning-outline-rounded"
          :description="
            $t('components.subscriptionOfflineModal.incomplete', {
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
            icon="material-symbols:cloud-off-outline-rounded"
            :loading="busy"
            :disabled="username !== session?.username"
            @click="onSwitch"
          >
            {{ $t('components.subscriptionOfflineModal.switch') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
