<script setup lang="ts">
import type { AccountWithBalance } from '~/lib/accounts'
import { formatMoney } from '~/lib/money'

definePageMeta({
  layout: 'wallet',
  sync: ['accounts', 'records'],
})

const route = useRoute()
const { locale } = useI18n()

// the global wallet middleware refuses a route whose walletId isn't a UUID, and the wallet layout sends the user back when no such wallet exists
const walletId = computed(() => route.params.walletId as string)

const { accounts, query } = useWalletAccounts(walletId)

const loading = useFirstSync(['accounts'], query)

const creating = ref(false)
const editing = ref<AccountWithBalance | null>(null)
const deleting = ref<AccountWithBalance | null>(null)

const editingOpen = useTargetModal(editing)
</script>

<template>
  <div
    class="flex w-full grow flex-col items-center gap-4 p-6 pt-0 sm:mx-auto sm:max-w-lg md:max-w-xl"
  >
    <USkeleton v-if="loading && accounts.length === 0" class="h-24 w-full" />

    <ul class="flex w-full flex-col gap-2">
      <li v-for="account of accounts" :key="account.id" class="flex gap-2">
        <UButton
          color="neutral"
          variant="ghost"
          class="grow p-3"
          @click="editing = account"
        >
          <span
            class="size-4 shrink-0 rounded-full"
            :style="{ backgroundColor: account.color }"
          />
          <span class="grow truncate text-left">{{ account.name }}</span>
          <span class="shrink-0">{{
            formatMoney(account.balance, account.currency, locale)
          }}</span>
          <UIcon
            name="material-symbols:edit-outline-rounded"
            class="shrink-0 text-lg"
          />
        </UButton>
        <UButton
          icon="material-symbols:delete-outline-rounded"
          color="error"
          variant="ghost"
          square
          class="p-3"
          :aria-label="$t('general.delete')"
          @click="deleting = account"
        />
      </li>
    </ul>

    <UButton block @click="creating = true">
      {{ $t('pages.wallets-walletId-accounts.create') }}
    </UButton>

    <AccountFormModal
      v-model:open="creating"
      :wallet-id="walletId"
      :account="null"
    />

    <AccountFormModal
      v-model:open="editingOpen"
      :wallet-id="walletId"
      :account="editing"
    />

    <AccountDeleteModal v-model="deleting" />
  </div>
</template>
