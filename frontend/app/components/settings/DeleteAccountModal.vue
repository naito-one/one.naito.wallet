<script setup lang="ts">
import { downloadWalletExport, selectWholeWallet } from '~/lib/export'
import { authenticatedClient, logout, session } from '~/lib/session'
import { walletContents } from '~/lib/wallet'
import { runAfterRedraw } from '~/utils'

const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const toast = useToast()
const failed = useErrorToast()
const localePath = useLocalePath()
const { completeWallet } = useWalletCompletion()
// unopened wallets are filtered out, so their placeholder name is never shown
const { items, keptOffline } = useWalletItems('')

/**
 * Wallets with rows on this device. We never held the key of an unopened wallet, so it has nothing to export
 */
const exportable = computed(() => items.value?.filter((item) => !item.unopened))

const busy = ref(false)
const downloading = ref(false)
/**
 * Names of the wallets the last download couldn't complete. Null before the user downloaded
 */
const incomplete = ref<string[] | null>(null)
const incompleteNames = computed(() =>
  incomplete.value?.map((name) => `"${name}"`).join(', '),
)
const username = ref('')

useModalHistory(open, () => !busy.value && !downloading.value)

watch(open, (value) => {
  if (!value) {
    incomplete.value = null
    username.value = ''
    downloaded.value = false
  }
})

const downloaded = ref(false)

/**
 * Download every wallet this device holds, one file per wallet
 *
 * We first download the missing rows of each wallet when we can
 */
async function onDownload() {
  const all = exportable.value
  if (downloading.value || !all) {
    return
  }
  downloading.value = true
  await runAfterRedraw()
  try {
    const missing: string[] = []
    for (const item of all) {
      const whole =
        keptOffline.value.has(item.wallet.id) || (await completeWallet(item))
      const contents = await walletContents(item.wallet.id)
      downloadWalletExport(item.wallet, selectWholeWallet(contents))
      if (!whole) {
        missing.push(item.wallet.name)
      }
    }
    incomplete.value = missing
    downloaded.value = true
  } catch (e) {
    failed(t('components.settingsDeleteAccountModal.downloadFailed'), e)
  } finally {
    downloading.value = false
  }
}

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
    const { tokensDeleted } = await authenticatedClient().users.deleteCurrent()
    if (!tokensDeleted) {
      toast.add({
        title: t('components.settingsDeleteAccountModal.cardNotDeleted.title'),
        description: t(
          'components.settingsDeleteAccountModal.cardNotDeleted.description',
        ),
        color: 'warning',
        icon: 'material-symbols:warning-outline-rounded',
        // the user has to read it, so it stays until they close it
        duration: Infinity,
      })
    }
    await logout()
    open.value = false
    await navigateTo(localePath('/login'))
  } catch (e) {
    failed(t('components.settingsDeleteAccountModal.failed'), e)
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
        <ul class="list-disc ps-5">
          <li>{{ $t('components.settingsDeleteAccountModal.permanent') }}</li>
          <li>{{ $t('components.settingsDeleteAccountModal.shared') }}</li>
          <li>{{ $t('components.settingsDeleteAccountModal.paidTime') }}</li>
        </ul>
        <template v-if="exportable && exportable.length > 0">
          <i18n-t
            keypath="components.settingsDeleteAccountModal.backup"
            tag="p"
          >
            <template v-slot:portability>
              <UTooltip
                arrow
                :text="
                  $t('components.settingsDeleteAccountModal.portabilityTooltip')
                "
              >
                <ULink
                  class="text-primary inline-flex items-center gap-0.5 align-[-0.2rem] underline"
                  ><UIcon name="material-symbols:open-in-new-rounded" />
                  {{
                    $t('components.settingsDeleteAccountModal.portability')
                  }}</ULink
                >
              </UTooltip>
            </template>
          </i18n-t>

          <UButton
            block
            variant="soft"
            :icon="
              downloaded
                ? 'material-symbols:check-circle-outline-rounded'
                : 'material-symbols:download-rounded'
            "
            :loading="downloading"
            :disabled="busy || downloaded"
            @click="onDownload"
            color="secondary"
            class="mt-6"
          >
            {{
              downloaded
                ? $t('components.settingsDeleteAccountModal.downloaded')
                : $t('components.settingsDeleteAccountModal.download')
            }}
          </UButton>
        </template>
        <UAlert
          v-if="incomplete && incomplete.length > 0"
          color="warning"
          variant="subtle"
          icon="material-symbols:warning-outline-rounded"
          :description="
            $t('components.settingsDeleteAccountModal.incomplete', {
              names: incompleteNames,
            })
          "
        />
        <UFormField
          :label="
            $t('components.settingsDeleteAccountModal.confirmUsername', {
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
        <div class="mt-3 flex gap-2">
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
            :disabled="downloading || username !== session?.username"
            @click="onDelete"
          >
            {{ $t('components.settingsDeleteAccountModal.delete') }}
          </UButton>
        </div>
      </div>
    </template>
  </UModal>
</template>
