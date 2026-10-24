<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'records', 'planned', 'planned_labels', 'planned_entries'],
})

const route = useRoute()

// the global wallet middleware already checked that walletId is a UUID, and the wallet layout that the wallet exists
const walletId = computed(() => route.params.walletId as string)

useMaterialisePlanned(walletId)

const { accounts, query } = useWalletAccounts(walletId)

const loading = useFirstSync(['accounts'], query)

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
    class="flex w-full grow flex-col items-center p-3 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl md:p-6"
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
        v-for="account of accounts"
        :key="account.id"
        class="bg-elevated flex rounded-md"
      >
        <UTooltip arrow :text="$t('general.editAccount')">
          <button
            class="flex h-14 grow items-center pr-0 pl-4"
            @click="openWith(account)"
          >
            <span
              class="size-4 shrink-0 rounded-full"
              :style="{ backgroundColor: account.color }"
            ></span>
            <span class="mx-2 w-0 grow truncate text-left">{{
              account.name
            }}</span>
            <Money
              :colored="false"
              :amount="account.balance"
              :currency="account.currency"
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
        >
          <UIcon name="material-symbols:delete-outline-rounded" />
        </IconButton>
      </li>
    </ul>

    <UButton class="mt-4" block @click="openWith(null)">
      {{ $t('general.createAccount') }}
    </UButton>

    <AccountFormModal
      v-model:open="open"
      :wallet-id="walletId"
      :account="editing"
    />

    <AccountDeleteModal v-model="deleting" />
  </div>
</template>
