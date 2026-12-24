<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { moneyToNumber } from '~/lib/money'
import { matchesSearch } from '~/utils'

definePageMeta({
  layout: 'wallet',
})

const route = useRoute()
const { t, locale } = useI18n()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const { accounts, query } = useWalletAccounts(walletId)

const loading = useFirstSync(['accounts'], query)

const text = ref('')
const sort = ref<'name' | 'recent' | 'balance'>('name')

const sortItems = computed(() => [
  { value: 'name' as const, label: t('general.sorts.name') },
  { value: 'recent' as const, label: t('general.sorts.recent') },
  {
    value: 'balance' as const,
    label: t('pages.wallets-walletId-accounts.sortBalance'),
  },
])

const shown = computed(() =>
  accounts.value
    .filter((account) =>
      matchesSearch(text.value, [account.name, account.currency]),
    )
    .sort((one, other) => {
      if (sort.value === 'recent') {
        return (
          other.created.getTime() - one.created.getTime() ||
          one.id.localeCompare(other.id)
        )
      }
      // balances in different currencies are compared as plain numbers
      if (sort.value === 'balance') {
        return (
          moneyToNumber(other.balance) - moneyToNumber(one.balance) ||
          one.id.localeCompare(other.id)
        )
      }
      return (
        one.name.localeCompare(other.name, locale.value) ||
        one.id.localeCompare(other.id)
      )
    }),
)

const editing = ref<AccountWithBalance | null>(null)
const deleting = ref<AccountWithBalance | null>(null)

const open = ref(false)

function openWith(account: AccountWithBalance | null) {
  editing.value = account
  open.value = true
}
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center p-3 pt-0! pb-20 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
  >
    <h2 class="mb-4 text-center text-lg font-medium">
      {{ $t('pages.wallets-walletId-accounts.wallets-walletId-accounts') }}
    </h2>
    <ul class="flex w-full flex-col gap-2">
      <template v-if="loading && accounts.length === 0">
        <li>
          <USkeleton class="h-14 w-full" />
        </li>
        <li>
          <USkeleton class="h-14 w-full" />
        </li>
      </template>

      <li
        v-if="!loading && accounts.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">
          {{ $t('pages.wallets-walletId-accounts.empty') }}
        </p>
      </li>

      <li
        v-else-if="accounts.length > 0 && shown.length === 0"
        class="text-muted flex h-14 items-center justify-center italic"
      >
        <p class="text-center">
          {{ $t('pages.wallets-walletId-accounts.noMatch') }}
        </p>
      </li>

      <li
        v-for="account of shown"
        :key="account.id"
        class="bg-elevated flex rounded-md"
      >
        <UTooltip arrow :text="$t('general.editAccount')">
          <button
            class="flex h-14 grow items-center ps-4 pe-0"
            @click="openWith(account)"
          >
            <span
              class="size-4 shrink-0 rounded-full"
              :style="{ backgroundColor: account.color }"
            ></span>
            <span class="mx-2 w-0 grow truncate text-start">{{
              account.name
            }}</span>
            <Money
              :colored="false"
              :amount="account.balance"
              :currency="account.currency"
              :decimals="account.decimals"
              class="shrink-0"
            />
            <UIcon class="w-13" name="material-symbols:edit-outline-rounded" />
          </button>
        </UTooltip>
        <IconButton
          :label="$t('general.delete')"
          class="w-13 justify-center"
          color="neutral"
          variant="ghost"
          @click="deleting = account"
          icon="material-symbols:delete-outline-rounded"
        />
      </li>
    </ul>

    <UTooltip arrow :text="$t('general.createAccountTooltip')">
      <UButton class="mt-4" block @click="openWith(null)">
        {{ $t('general.createAccount') }}
      </UButton>
    </UTooltip>

    <AccountFormModal
      v-model:open="open"
      :wallet-id="walletId"
      :account="editing"
    />

    <AccountDeleteModal v-model="deleting" />
  </div>

  <FilterBar v-model:text="text" v-model:sort="sort" :sorts="sortItems" />
</template>
