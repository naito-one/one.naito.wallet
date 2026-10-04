<script setup lang="ts">
import type { AccountWithBalance } from '~/composables/useWalletData'
import { formatMoney } from '~/lib/money'
import { useBlackText } from '~/utils'

defineProps<{
  walletId: string
  accounts: AccountWithBalance[]
}>()

/**
 * The accounts the rest of the page is narrowed to. Empty means every account, which is how the page starts
 */
const shown = defineModel<Set<string>>('shown', { required: true })

const { locale } = useI18n()

const creating = ref(false)

function toggle(accountId: string) {
  const next = new Set(shown.value)
  if (!next.delete(accountId)) {
    next.add(accountId)
  }
  shown.value = next
}

function dimmed(accountId: string) {
  return shown.value.size > 0 && !shown.value.has(accountId)
}
</script>

<template>
  <div class="flex w-full items-center justify-between">
    <h2 class="text-lg font-medium">
      {{ $t('components.overviewAccounts.title') }}
    </h2>
    <UButton
      icon="material-symbols:settings-outline-rounded"
      color="neutral"
      variant="ghost"
      square
      class="print:hidden"
      :aria-label="$t('components.overviewAccounts.manage')"
      :to="`/wallets/${walletId}/accounts`"
    />
  </div>

  <ul class="flex w-full flex-wrap gap-2">
    <li v-for="account of accounts" :key="account.id" class="grow basis-40">
      <button
        type="button"
        class="flex w-full cursor-pointer flex-col rounded-md p-2 transition-[filter]"
        :style="{ backgroundColor: account.color }"
        :class="[
          useBlackText(account.color) ? 'text-black' : 'text-white',
          dimmed(account.id) ? 'brightness-150 contrast-50 grayscale' : '',
        ]"
        @click="toggle(account.id)"
      >
        <span class="truncate text-sm">{{ account.name }}</span>
        <span>{{
          formatMoney(account.balance, account.currency, locale)
        }}</span>
      </button>
    </li>
    <li class="grow basis-40 print:hidden">
      <UButton
        color="neutral"
        variant="outline"
        block
        class="h-full"
        icon="material-symbols:add-rounded"
        @click="creating = true"
      >
        {{ $t('components.overviewAccounts.create') }}
      </UButton>
    </li>
  </ul>

  <AccountFormModal
    v-model:open="creating"
    :wallet-id="walletId"
    :account="null"
  />
</template>
