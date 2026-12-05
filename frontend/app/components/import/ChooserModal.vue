<script setup lang="ts">
import { incomingFile } from '~/lib/incomingFile'
import { lockedSession } from '~/lib/session'

const { t } = useI18n()

const { items, queries } = useWalletItems(t('pages.index.sharedWallet'))
// known users too, because a shared wallet is only listed once its issuer's entry is stored
const loading = useFirstSync(
  ['wallets', 'wallet_grants_held', 'known_users'],
  queries.wallets,
  queries.grants,
  queries.knownUsers,
)
const writable = computed(() =>
  (items.value ?? []).filter((item) => item.canWrite && !item.unopened),
)

// a locked session shows the unlock modal first
const open = computed({
  get: () =>
    incomingFile.value !== null &&
    !incomingFile.value.target &&
    !lockedSession.value,
  set: (value) => {
    // leaving the page closes every modal, which must not drop the file once the user chose its wallet
    if (!value && !incomingFile.value?.target) {
      incomingFile.value = null
    }
  },
})
useModalHistory(open)

/**
 * True if the file may be a wallet export, the only kind of file a new wallet starts from
 */
const exported = computed(() =>
  /\.json$/i.test(incomingFile.value?.file.name ?? ''),
)

async function choose(target: string) {
  if (!incomingFile.value) {
    return
  }
  incomingFile.value = { ...incomingFile.value, target }
  await navigateTo(target === 'new' ? '/' : `/wallets/${target}/import`)
}

// nothing to choose from
watchEffect(() => {
  if (
    open.value &&
    !loading.value &&
    !exported.value &&
    writable.value.length === 1
  ) {
    void choose(writable.value[0]!.wallet.id)
  }
})
</script>
<template>
  <UModal
    v-model:open="open"
    :title="$t('components.importChooserModal.title')"
    :description="
      $t('components.importChooserModal.description', {
        name: incomingFile?.file.name,
      })
    "
  >
    <template #body>
      <div class="flex flex-col gap-2">
        <UButton
          v-for="item in writable"
          :key="item.wallet.id"
          color="neutral"
          variant="soft"
          block
          :label="item.wallet.name"
          @click="choose(item.wallet.id)"
        />
        <UButton
          v-if="exported"
          icon="material-symbols:add-rounded"
          block
          :label="$t('components.importChooserModal.newWallet')"
          @click="choose('new')"
        />
        <template v-if="!writable.length">
          <!-- the height and corners of one wallet's button -->
          <USkeleton v-if="loading" class="order-first h-8 w-full rounded-md" />
          <p v-else-if="!exported" class="text-muted text-sm">
            {{ $t('components.importChooserModal.noWallet') }}
          </p>
        </template>
      </div>
    </template>
  </UModal>
</template>
