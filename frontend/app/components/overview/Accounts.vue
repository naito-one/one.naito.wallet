<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { formatMoney } from '~/lib/money'
import { useBlackText } from '~/utils'

const props = defineProps<{
  loading: boolean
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
  // manually selecting every account is the same as showing all of them
  if (next.size === props.accounts.length) {
    next.clear()
  }
  shown.value = next
}

function dimmed(accountId: string) {
  return shown.value.size > 0 && !shown.value.has(accountId)
}

const elementBaseClass = 'w-1/2 p-1 sm:w-1/3'
</script>

<template>
  <section class="flex w-full flex-col gap-2">
    <div class="flex w-full items-center justify-between">
      <h2 class="text-muted text-lg">
        {{ $t('components.overviewAccounts.title') }}
      </h2>
      <UTooltip arrow :text="$t('components.overviewAccounts.manage')">
        <UButton
          icon="material-symbols:edit-outline-rounded"
          square
          color="neutral"
          variant="soft"
          href="/"
          class="print:hidden"
          :to="`/wallets/${walletId}/accounts`"
        />
      </UTooltip>
    </div>

    <ul class="flex w-full flex-wrap sm:justify-center">
      <template v-if="loading && accounts.length === 0">
        <li :class="elementBaseClass">
          <USkeleton class="h-15 w-full" />
        </li>
        <li :class="elementBaseClass">
          <USkeleton class="h-15 w-full" />
        </li>
      </template>
      <li
        v-else
        v-for="account of accounts"
        :key="account.id"
        :class="elementBaseClass"
      >
        <UTooltip
          arrow
          :disabled="accounts.length < 2"
          :text="
            shown.size > 0
              ? dimmed(account.id)
                ? $t('components.overviewAccounts.filter.also')
                : shown.size === 1
                  ? $t('components.overviewAccounts.filter.all')
                  : $t('components.overviewAccounts.filter.stop')
              : $t('components.overviewAccounts.filter.only')
          "
        >
          <button
            class="flex w-full flex-col items-start rounded-md px-4 py-2 text-left transition-[filter]"
            :style="{ backgroundColor: account.color }"
            :class="[
              useBlackText(account.color) ? 'text-black' : 'text-white',
              dimmed(account.id) ? 'brightness-150 contrast-50 grayscale' : '',
              accounts.length > 1 ? 'cursor-pointer' : '',
            ]"
            @click="toggle(account.id)"
          >
            <span class="w-full truncate text-sm font-light">{{
              account.name
            }}</span>
            <span class="font-medium">{{
              formatMoney(account.balance, account.currency, locale)
            }}</span>
          </button>
        </UTooltip>
      </li>
      <li :class="`${elementBaseClass} print:hidden`">
        <UButton
          color="neutral"
          variant="outline"
          block
          class="h-full"
          @click="creating = true"
        >
          {{ $t('general.createAccount') }}
        </UButton>
      </li>
    </ul>
  </section>

  <AccountFormModal
    v-model:open="creating"
    :wallet-id="walletId"
    :account="null"
  />
</template>
